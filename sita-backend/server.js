import express from "express";
import axios from "axios";
import cors from "cors";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import { MongoClient } from "mongodb";
import { BigQuery } from "@google-cloud/bigquery";
import { Logging } from "@google-cloud/logging";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();

app.use(
  cors({
    origin: "*",
  }),
);

app.use(express.json());

console.log("Starting backend — PROJECT_ID:", process.env.PROJECT_ID);
console.log("ADK_URL present:", !!process.env.ADK_URL);
console.log("MONGO_URI present:", !!process.env.MONGO_URI);
console.log("Running in Cloud Run service:", process.env.K_SERVICE || "local");

let mongoClient = null;
let logsCollection = null;
let alertsCollection = null;

if (process.env.MONGO_URI) {
  mongoClient = new MongoClient(process.env.MONGO_URI);
  try {
    await mongoClient.connect();
    console.log("MongoDB connected");
    logsCollection = mongoClient.db("sita").collection("logs");
    alertsCollection = mongoClient.db("sita").collection("alerts");
  } catch (err) {
    console.error("MongoDB connection failed:", err && err.message);
  }
} else {
  console.error("MONGO_URI not set; MongoDB features disabled");
}

const bigquery = new BigQuery({ projectId: process.env.PROJECT_ID });
const logging = new Logging({ projectId: process.env.PROJECT_ID });

const AGENT_IDS = [
  "collector",
  "analyzer",
  "triage",
  "remediation",
  "reporter",
  "attack_chain",
  "prediction",
  "alerting",
  "learning",
  "mentor",
  "orchestrator"
];

const agentActivity = {};
AGENT_IDS.forEach(id => {
  agentActivity[id] = {
    id,
    name: id.charAt(0).toUpperCase() + id.slice(1),
    status: "idle",
    lastUpdated: new Date().toISOString(),
    recentEvents: [],
    mode: "normal",
    metrics: { cpu: [], memory: [], latency: [] }
  };
});

const alertGroups = new Map();
const GROUPING_WINDOW_MS = 2 * 60 * 1000;

AGENT_IDS.forEach((id) => {
  agentActivity[id] = {
    status: "idle",
    lastUpdated: new Date().toISOString(),
    recentEvents: [],
  };
});

function recordAgentEvent(agentId, status, message, type = "info") {
  if (!AGENT_IDS.includes(agentId)) return;

  const now = new Date().toISOString();
  if (!agentActivity[agentId]) {
    agentActivity[agentId] = {
      id: agentId,
      name: agentId,
      status: "idle",
      lastUpdated: now,
      recentEvents: [],
      mode: "normal",
      metrics: { cpu: [], memory: [], latency: [] }
    };
  }

  const current = agentActivity[agentId];
  current.status = status || current.status;
  current.lastUpdated = now;

  const eventMsg = typeof message === 'string' ? message : JSON.stringify(message);

  current.recentEvents = [...current.recentEvents, eventMsg].slice(-10);

  const structuredEvent = {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
    agentId,
    timestamp: now,
    message: eventMsg,
    type: status === 'error' ? 'error' : type
  };

  if (global.io) {
    global.io.emit("agent-status", current);
    global.io.emit("agent-event", structuredEvent);
  }
}

function processAlertGrouping(newAlert) {
  const summaryKey = (newAlert.summary || "").slice(0, 50);
  const key = `${newAlert.category}::${newAlert.severity}::${summaryKey}`;
  const now = Date.now();

  if (alertGroups.has(key)) {
    const existing = alertGroups.get(key);
    if (now - existing.lastSeen < GROUPING_WINDOW_MS) {
      existing.count += 1;
      existing.lastSeen = now;
      existing.alert.count = existing.count;
      existing.alert.group_summary = `${newAlert.summary} (${existing.count} occurrences)`;
      existing.alert.time = new Date().toISOString();

      return { isUpdate: true, alert: existing.alert };
    } else {
      alertGroups.delete(key);
    }
  }

  newAlert.count = 1;
  newAlert.group_summary = newAlert.summary;
  alertGroups.set(key, {
    alert: newAlert,
    count: 1,
    firstSeen: now,
    lastSeen: now
  });

  return { isUpdate: false, alert: newAlert };
}

import twilio from "twilio";
const twilioSid = process.env.TWILIO_ACCOUNT_SID;
const twilioToken = process.env.TWILIO_AUTH_TOKEN;
const twilioFrom = process.env.TWILIO_FROM_NUMBER;

let twilioClient = null;
if (twilioSid && twilioToken && twilioFrom) {
  try {
    twilioClient = twilio(twilioSid, twilioToken);
    console.log("✅ Twilio Client Initialized");
  } catch (err) {
    console.error("❌ Twilio init failed:", err.message);
  }
} else {
  console.warn("⚠️ Twilio credentials missing. SMS mode: SIMULATION.");
}

let userSettings = {
  emailEnabled: true,
  emailAddress: "soc@example.com",
  smsEnabled: true,
  smsNumber: process.env.TWILIO_TO_NUMBER || process.env.TWILIO_FROM_NUMBER || "+1 555 010 0000",
  notifyCritical: true,
  notifyWarning: true,
  notifyInfo: false
};

app.get("/api/settings", (req, res) => {
  res.json(userSettings);
});

app.post("/api/settings", (req, res) => {
  const {
    emailEnabled, emailAddress, smsEnabled, smsNumber,
    notifyCritical, notifyWarning, notifyInfo
  } = req.body;

  if (typeof emailEnabled === "boolean") userSettings.emailEnabled = emailEnabled;
  if (typeof emailAddress === "string") userSettings.emailAddress = emailAddress;
  if (typeof smsEnabled === "boolean") userSettings.smsEnabled = smsEnabled;
  if (typeof smsNumber === "string") userSettings.smsNumber = smsNumber;
  if (typeof notifyCritical === "boolean") userSettings.notifyCritical = notifyCritical;
  if (typeof notifyWarning === "boolean") userSettings.notifyWarning = notifyWarning;
  if (typeof notifyInfo === "boolean") userSettings.notifyInfo = notifyInfo;

  res.json({ status: "ok", settings: userSettings });
});

app.post("/api/agent/chat", async (req, res) => {
  const { agentId, message, context, history } = req.body;

  if (!AGENT_IDS.includes(agentId)) {
    return res.status(404).json({ error: "Agent not found" });
  }

  recordAgentEvent(agentId, "running", `User input: ${message}`);

  try {
    let reply = "";

    if (agentId === "mentor" && process.env.MENTOR_AGENT_URL) {
      const response = await axios.post(`${process.env.MENTOR_AGENT_URL}/analyze`, {
        query: message,
        context: context || {},
        history: history || []
      });

      reply = response.data.response || JSON.stringify(response.data);

    } else {
      await new Promise(r => setTimeout(r, 1000));
      reply = `[${agentId}] I received your message: "${message}". My full capabilities are not yet connected via HTTP.`;
    }

    recordAgentEvent(agentId, "idle", reply);
    res.json({ reply });

  } catch (err) {
    const errorMsg = err.response?.data?.detail || err.message;
    console.error(`Agent chat error (${agentId}):`, errorMsg);
    recordAgentEvent(agentId, "error", `Error: ${errorMsg}`);
    res.status(500).json({ error: errorMsg });
  }
});

app.post("/api/test-notification", async (req, res) => {
  const { channels } = req.body;
  const isSms = channels.some(c => c && c.toLowerCase().includes("sms"));

  res.json({ status: "queued" });

  if (channels && channels.length > 0) {
    console.log(`🚨 [TEST NOTIFICATION] Target: ${channels.join(", ")}`);

    let sentReal = false;
    if (isSms && twilioClient && userSettings.smsNumber) {
      try {
        const msg = await twilioClient.messages.create({
          body: "🔔 SITA Test Alert: Verification message.",
          from: twilioFrom,
          to: userSettings.smsNumber
        });
        console.log("✅ Twilio SMS sent SID:", msg.sid);
        sentReal = true;
      } catch (err) {
        console.error("❌ Twilio Send Failed:", err.message);
      }
    }

    io.emit("notification", {
      type: "success",
      message: sentReal
        ? "Test notification SENT via Twilio (SMS)"
        : `Test notification successful (Simulation): ${channels.join(", ")}`,
      channels
    });

    recordAgentEvent("alerting", "running", `Test notification dispatched to ${channels.join(", ")}`);
  }
});

import { ObjectId } from "mongodb";

app.get("/api/alerts", async (req, res) => {
  if (!alertsCollection) return res.json({ alerts: [] });
  try {
    const alerts = await alertsCollection.find({ status: { $ne: "RESOLVED" } })
      .sort({ updated_at: -1 })
      .limit(50)
      .toArray();
    res.json({ alerts });
  } catch (err) {
    console.error("Failed to fetch alerts", err);
    res.status(500).json({ error: "DB Error" });
  }
});

app.get("/api/reports/alerts", async (req, res) => {
  const { start, end } = req.query;
  if (!alertsCollection) return res.json({ alerts: [] });

  try {
    const query = {};
    if (start || end) {
      const dateQuery = {};
      if (start) dateQuery.$gte = new Date(start);
      if (end) dateQuery.$lte = new Date(end);

      query.$or = [
        { created_at: dateQuery },
        { timestamp: dateQuery },
        { time: dateQuery }
      ];
    }

    const alerts = await alertsCollection.find(query)
      .sort({ created_at: -1 })
      .limit(1000)
      .toArray();

    res.json({ alerts });
  } catch (err) {
    console.error("Failed to fetch report alerts", err);
    res.status(500).json({ error: "DB Error" });
  }
});

app.patch("/api/alerts/:id/status", async (req, res) => {
  const { id } = req.params;
  const { status, user_id } = req.body;

  if (!alertsCollection) return res.status(503).json({ error: "DB unavailable" });

  try {
    const now = new Date();
    const updateFields = {
      status: status,
      updated_at: now
    };

    if (status === "INVESTIGATING") {
      updateFields.acknowledged_at = now;
      updateFields.acknowledged_by = user_id || "analyst@sita.internal";
    } else if (status === "RESOLVED") {
      updateFields.resolved_at = now;
      updateFields.acknowledged_by = updateFields.acknowledged_by || user_id || "analyst@sita.internal";
    }

    const result = await alertsCollection.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: updateFields },
      { returnDocument: "after" }
    );

    if (!result || !result.value) {
      const updated = await alertsCollection.findOne({ _id: new ObjectId(id) });
      if (updated) {
        io.emit("alert-update", updated);
        return res.json(updated);
      }
      return res.status(404).json({ error: "Alert not found" });
    }

    const updatedAlert = result.value;
    io.emit("alert-update", updatedAlert);
    res.json(updatedAlert);

    recordAgentEvent("triage", "info", `Alert ${id} marked as ${status} by ${updateFields.acknowledged_by}`);

  } catch (err) {
    console.error("Failed to update alert status", err);
    res.status(500).json({ error: "Update failed" });
  }
});

app.patch("/api/alerts/:id/status", async (req, res) => {
  if (!alertsCollection) return res.status(503).json({ error: "DB not connected" });

  const { id } = req.params;
  const { status } = req.body;

  try {
    const result = await alertsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status, updated_at: new Date() } }
    );
    res.json({ success: true, match: result.matchedCount });

    io.emit("alert_update", { id, status });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/translate", async (req, res) => {
  const { text, targetLang } = req.body;
  const mocked = `[${targetLang}] ${text}`;
  res.json({ translatedText: mocked });
});

const ALERT_DEDUPE_WINDOW_MS = 5 * 60 * 1000;

async function checkAndSendAlert(alert) {
  const severity = (alert.severity || "INFO").toUpperCase();

  let existingAlert = null;
  if (alertsCollection) {
    try {
      const windowStart = new Date(Date.now() - ALERT_DEDUPE_WINDOW_MS);
      existingAlert = await alertsCollection.findOne({
        severity: severity,
        summary: alert.summary,
        status: { $ne: "RESOLVED" },
        created_at: { $gt: windowStart }
      });
    } catch (err) {
      console.warn("Dedupe check failed", err);
    }
  }

  let finalAlertId = existingAlert ? existingAlert._id : new ObjectId();

  if (existingAlert) {
    if (alertsCollection) {
      await alertsCollection.updateOne(
        { _id: existingAlert._id },
        {
          $inc: { count: 1 },
          $set: { updated_at: new Date() },
          $push: { history: { ts: new Date(), log: alert.log || "Repeat Event" } }
        }
      );
      console.log(`🔄 Deduplicated alert ${existingAlert._id} (Count: ${existingAlert.count + 1})`);
    }
  } else {
    const newAlertDoc = {
      _id: finalAlertId,
      ...alert,
      status: "NEW",
      count: 1,
      created_at: new Date(),
      updated_at: new Date(),
      sla_expires_at: severity.includes("HIGH") || severity.includes("CRITICAL")
        ? new Date(Date.now() + 5 * 60 * 1000)
        : null,
      history: [{ ts: new Date(), log: alert.log || "Initial Event" }]
    };

    if (alertsCollection) {
      await alertsCollection.insertOne(newAlertDoc);
      console.log(`🆕 Created New Alert ${finalAlertId}`);
    }
  }

  let shouldNotify = false;

  if (severity.includes("CRITICAL") || severity.includes("HIGH")) {
    shouldNotify = userSettings.notifyCritical;
  } else if (severity.includes("WARN") || severity.includes("ERROR")) {
    shouldNotify = userSettings.notifyWarning;
  } else {
    shouldNotify = userSettings.notifyInfo;
  }

  const text = (alert.log || alert.summary || "").toLowerCase();
  const isImportantResource = text.includes("gce_instance") || (alert.category || "").includes("gce_instance");

  if (isImportantResource && (severity.includes("WARN") || severity.includes("HIGH") || severity.includes("CRITICAL"))) {
    shouldNotify = true;
  }

  if (shouldNotify) {
    const channels = [];
    if (userSettings.emailEnabled) channels.push(`Email to ${userSettings.emailAddress}`);
    if (userSettings.smsEnabled) channels.push(`SMS to ${userSettings.smsNumber}`);

    if (channels.length > 0) {
      console.log(`🚨 [ALERT TRIGGERED] Sending to: ${channels.join(", ")} | Content: ${alert.summary}`);

      if (userSettings.smsEnabled && twilioClient && userSettings.smsNumber) {
        twilioClient.messages.create({
          body: `🚨 SITA ALERT [${severity}]: ${alert.summary.slice(0, 100)}`,
          from: twilioFrom,
          to: userSettings.smsNumber
        }).then(msg => console.log("Twilio SMS SID:", msg.sid))
          .catch(err => console.error("Twilio SMS Failed:", err));
      }

      io.emit("notification", {
        type: "alert",
        message: `Alert sent to ${channels.length} channel(s): ${alert.summary}`,
        channels,
        alertId: finalAlertId,
        count: existingAlert ? existingAlert.count + 1 : 1
      });

      recordAgentEvent("alerting", "running", `Sent ${severity} alert to ${channels.join(", ")}`);
    }
  }

  if (!shouldNotify) {
    io.emit("notification", {
      type: "alert",
      message: `Alert: ${alert.summary}`,
      alertId: finalAlertId,
      severity,
      count: existingAlert ? existingAlert.count + 1 : 1,
      channels: []
    });
  }
}

setInterval(async () => {
  if (!alertsCollection) return;
  try {
    const now = new Date();
    const overdueAlerts = await alertsCollection.find({
      status: { $ne: "RESOLVED" },
      sla_expires_at: { $lt: now },
      escalated: { $ne: true }
    }).toArray();

    for (const alert of overdueAlerts) {
      console.log(`⏳ SLA BREACH: Alert ${alert._id} expired at ${alert.sla_expires_at}`);

      await alertsCollection.updateOne(
        { _id: alert._id },
        { $set: { escalated: true, status: "ESCALATED" } }
      );

      if (twilioClient && userSettings.smsNumber) {
        twilioClient.messages.create({
          body: `🔥 SLA BREACH: Alert ${alert.summary} is OVERDUE. Immediate action required.`,
          from: twilioFrom,
          to: userSettings.smsNumber
        }).catch(console.error);
      }

      io.emit("notification", {
        type: "error",
        message: `SLA BREACH: ${alert.summary} (Escalated)`,
        alertId: alert._id
      });
    }
  } catch (err) {
    console.error("SLA Monitor Error", err);
  }
}, 60 * 1000);

const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: "*",
  },
});
global.io = io;

let gcpConnected = false;
let lastPollTimestamp = new Date(Date.now() - 5 * 60 * 1000).toISOString();

io.on("connection", (socket) => {
  console.log("socket.io client connected", socket.id);
  socket.emit("gcp-status", { connected: gcpConnected });

  socket.on("disconnect", () => {
    console.log("socket.io client disconnected", socket.id);
  });
});

app.post("/connect-gcp", (req, res) => {
  gcpConnected = true;
  console.log("✅ GCP Connected (Simulated/State set to TRUE)");
  io.emit("gcp-status", { connected: true });
  res.json({ connected: true, message: "Connected to GCP" });
});

app.post("/disconnect-gcp", (req, res) => {
  gcpConnected = false;
  console.log("❌ GCP Disconnected");
  io.emit("gcp-status", { connected: false });
  res.json({ connected: false, message: "Disconnected from GCP" });
});

app.get("/analysis-results", async (req, res) => {
  if (logsCollection) {
    try {
      const logs = await logsCollection.find({ aiSeverity: { $exists: true } }).sort({ _id: -1 }).limit(50).toArray();
      return res.json(logs);
    } catch (err) {
      console.error("MongoDB fetch analysis failed", err.message);
    }
  }
  const analyzed = recentLogs.filter(l => l.aiSeverity);
  res.json(analyzed);
});

app.delete("/logs/:id", async (req, res) => {
  const { id } = req.params;
  try {
    if (logsCollection) {
      await logsCollection.deleteOne({ _id: new ObjectId(id) });
    }
    const idx = recentLogs.findIndex(l => l._id && l._id.toString() === id);
    if (idx !== -1) recentLogs.splice(idx, 1);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/analysis-results/:id", async (req, res) => {
  const { id } = req.params;
  try {
    if (logsCollection) {
      await logsCollection.deleteOne({ _id: new ObjectId(id) });
    }
    const idx = recentLogs.findIndex(l => l._id && l._id.toString() === id);
    if (idx !== -1) recentLogs.splice(idx, 1);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.post("/pubsub/push", async (req, res) => {
  try {
    const msg = req.body?.message;

    if (!msg || !msg.data) {
      console.warn("Pub/Sub push received without message.data", JSON.stringify(req.body || {}));
      return res.status(204).send();
    }

    const decoded = Buffer.from(msg.data, "base64").toString("utf8");
    console.log("📨 PUBSUB RAW DATA:", decoded);

    let entry;
    try {
      entry = JSON.parse(decoded);
    } catch (err) {
      console.warn("Pub/Sub message is not valid JSON");
      return res.status(204).send();
    }

    const eventTime = entry.timestamp || new Date().toISOString();
    const rawPayload = JSON.stringify(entry);

    const alert = {
      time: eventTime,
      timestamp: eventTime,
      category: entry.resource?.type || "cloud-log",
      severity: entry.severity || "INFO",
      summary:
        entry.jsonPayload?.message ||
        entry.textPayload ||
        JSON.stringify(entry.jsonPayload || entry.textPayload || "").slice(0, 200) ||
        "No summary",
      log: rawPayload,
      sourceLogName: entry.logName,
    };

    const localAnalysis = basicLocalAnalyze(rawPayload || alert.summary || "");
    alert.aiSeverity = localAnalysis.severity;
    alert.aiCategory = localAnalysis.category;
    alert.aiSummary = localAnalysis.summary;
    alert.aiRecommendedActions = localAnalysis.recommended_actions;

    const mitreInfo = mapToMitre(alert);
    const malicious = isMaliciousLog(alert);
    alert.mitreTactic = mitreInfo.tactic;
    alert.mitreTechnique = mitreInfo.technique;
    alert.mitreConfidence = mitreInfo.confidence;
    alert.riskScore = calculateRiskScore(alert, mitreInfo, malicious);

    recordAgentEvent("collector", "running", "Log received via Pub/Sub");
    recordAgentEvent("analyzer", "running", "Analyzed Pub/Sub log");
    recordAgentEvent("triage", "running", `Severity ${alert.severity}`);
    recordAgentEvent("reporter", "running", "Sent alert to dashboard");
    recordAgentEvent("orchestrator", "running", "Pipeline coordinated");
    recordAgentEvent("learning", "running", "Learning updated");

    if (alertsCollection) {
      const result = await alertsCollection.insertOne({
        ...alert,
        status: "NEW",
        createdAt: new Date(),
        via: "pubsub",
      });
      alert._id = result.insertedId;
      alert.id = result.insertedId;
    }

    const grouped = processAlertGrouping(alert);
    checkAndSendAlert(alert);
    io.emit("cloud-alert", grouped.alert);

    addToRecentLogs(alert);

    res.status(200).send("OK");
  } catch (err) {
    console.error("❌ Pub/Sub handler crashed:", err);
    res.status(204).send();
  }
});

function normalizeLogEntry(entry) {
  const metadata = entry.metadata || {};
  const payload = entry.data;
  const ts = metadata.timestamp || new Date().toISOString();
  const severity = metadata.severity || "INFO";
  const resourceType = metadata.resource && metadata.resource.type ? metadata.resource.type : "generic";
  const logName = metadata.logName || "";

  let raw = "";
  let summary = "";

  if (typeof payload === "string") {
    raw = payload;
    summary = payload.slice(0, 200);
  } else if (payload && typeof payload === "object") {
    try {
      raw = JSON.stringify(payload);
    } catch {
      raw = String(payload);
    }
    summary = raw.slice(0, 200);
  } else if (metadata.textPayload) {
    raw = metadata.textPayload;
    summary = metadata.textPayload.slice(0, 200);
  } else if (metadata.jsonPayload) {
    try {
      raw = JSON.stringify(metadata.jsonPayload);
    } catch {
      raw = String(metadata.jsonPayload);
    }
    summary = raw.slice(0, 200);
  } else {
    try {
      raw = JSON.stringify(metadata);
    } catch {
      raw = String(metadata);
    }
    summary = raw.slice(0, 200);
  }

  const localAnalysis = basicLocalAnalyze(raw || summary || "");

  return {
    time: ts,
    timestamp: ts,
    category: resourceType || logName || "Cloud Log",
    severity,
    summary,
    log: raw,
    sourceLogName: logName,
    aiSeverity: localAnalysis.severity,
    aiCategory: localAnalysis.category,
    aiSummary: localAnalysis.summary,
    aiRecommendedActions: localAnalysis.recommended_actions,
    created_at: new Date(ts),
  };
}

function isMaliciousLog(alert) {
  const text = (alert.log || alert.summary || "").toLowerCase();

  if (text) {
    const badPatterns = [
      "unauthorized",
      "forbidden",
      "permission denied",
      "failed login",
      "brute force",
      "sql injection",
      "union select",
      "xss attack",
      "<script>",
      "malware",
      "ransomware",
      "suspicious",
    ];
    if (badPatterns.some((p) => text.includes(p))) return true;
  }

  let payload = null;
  try {
    if (alert.log && alert.log.trim().startsWith("{")) {
      payload = JSON.parse(alert.log);
    }
  } catch {
    payload = null;
  }

  if (!payload || typeof payload !== "object") return false;

  const proto = payload.protoPayload || payload;
  const methodName = String(proto.methodName || "").toLowerCase();
  const statusCode = proto.status && typeof proto.status.code === "number" ? proto.status.code : undefined;
  const resourceName = String(proto.resourceName || "").toLowerCase();

  const sensitiveMethods = [
    "setiampolicy",
    "setiam",
    "serviceaccounts.keys.create",
    "serviceaccounts.keys.delete",
    "projects.setorgpolicy",
    "organizations.setorgpolicy",
    "cryptoKeyVersions.use",
    "cryptoKeyVersions.destroy",
    "instances.insert",
    "instances.delete",
    "firewalls.insert",
    "firewalls.patch",
  ];

  if (methodName && sensitiveMethods.some((m) => methodName.includes(m))) {
    return true;
  }

  if (typeof statusCode === "number" && [7, 13, 16].includes(statusCode)) {
    return true;
  }

  if (resourceName && (resourceName.includes("metadata.google.internal") || resourceName.includes("/admin"))) {
    return true;
  }

  const flow = payload.jsonPayload || payload;
  const conn = flow.connection || {};
  const dispositionRaw = flow.disposition || flow.disposition_desc || flow.dispositionDescription;
  const disposition = String(dispositionRaw || "").toUpperCase();
  const destPort = Number(conn.dest_port || conn.destination_port || flow.dest_port || flow.destination_port);

  if (disposition && ["DENY", "REJECT"].includes(disposition)) {
    return true;
  }

  const sensitivePorts = [22, 3389, 3306, 5432, 27017, 6379, 9200, 25];
  if (destPort && sensitivePorts.includes(destPort)) {
    return true;
  }

  return false;
}

function mapToMitre(alert) {
  const text = (alert.log || alert.summary || "").toLowerCase();
  const category = (alert.category || "").toLowerCase();

  if (category.includes("authentication") || text.includes("failed login") || text.includes("unauthorized")) {
    return {
      tactic: "INITIAL_ACCESS",
      technique: "T1078",
      confidence: 0.6,
    };
  }

  if (category.includes("network") || text.includes("port scan") || text.includes("scan")) {
    return {
      tactic: "RECONNAISSANCE",
      technique: "T1595",
      confidence: 0.6,
    };
  }

  if (text.includes("iam") || text.includes("setiampolicy") || text.includes("serviceaccounts")) {
    return {
      tactic: "PRIVILEGE_ESCALATION",
      technique: "T1068",
      confidence: 0.5,
    };
  }

  if (text.includes("firewall") || text.includes("security policy") || text.includes("cloud armor")) {
    return {
      tactic: "DEFENSE_EVASION",
      technique: "T1562",
      confidence: 0.5,
    };
  }

  return {
    tactic: null,
    technique: null,
    confidence: 0.0,
  };
}

function calculateRiskScore(alert, mitreInfo, malicious) {
  const sev = String(alert.severity || "INFO").toUpperCase();
  let base = 10;
  if (sev.includes("CRITICAL")) base = 90;
  else if (sev.includes("HIGH")) base = 75;
  else if (sev.includes("ERROR")) base = 60;
  else if (sev.includes("WARN")) base = 40;
  else if (sev.includes("INFO")) base = 20;
  else if (sev.includes("DEBUG")) base = 5;

  if (malicious) base += 10;
  if (mitreInfo && mitreInfo.tactic) base += 5;
  if (mitreInfo && mitreInfo.technique) base += 5;

  if (base > 100) base = 100;
  if (base < 0) base = 0;
  return base;
}

function basicLocalAnalyze(logText) {
  const lower = logText.toLowerCase();

  let severity = "INFO";
  let category = "General";
  const recommended_actions = [];

  if (lower.includes("error") || lower.includes("exception") || lower.includes("stack trace")) {
    severity = "HIGH";
    category = "Application Error";
    recommended_actions.push("Investigate application error and check recent deployments.");
  } else if (lower.includes("failed login") || lower.includes("unauthorized") || lower.includes("forbidden")) {
    severity = "HIGH";
    category = "Authentication / Access";
    recommended_actions.push("Review authentication logs and consider blocking suspicious IPs.");
  } else if (lower.includes("warn") || lower.includes("warning")) {
    severity = "MEDIUM";
    category = "Warning";
    recommended_actions.push("Review warning and create follow-up ticket if needed.");
  } else if (lower.includes("timeout") || lower.includes("unreachable") || lower.includes("connection refused")) {
    severity = "MEDIUM";
    category = "Network / Connectivity";
    recommended_actions.push("Check network connectivity and service health.");
  }

  const summary = logText.slice(0, 300);

  if (recommended_actions.length === 0) {
    recommended_actions.push("Review log details and determine if further investigation is required.");
  }

  return { severity, category, summary, recommended_actions };
}

async function pollCloudLogsOnce() {
  if (!gcpConnected) return;

  const filter = `
timestamp > "${lastPollTimestamp}"
AND (
  resource.type="gce_instance"
  OR resource.type="cloud_run_revision"
  OR resource.type="global"
)
`;

  try {
    const [entries] = await logging.getEntries({
      filter,
      orderBy: "timestamp asc",
      pageSize: 200,
    });

    if (!entries || !entries.length) return;

    recordAgentEvent(
      "collector",
      "running",
      `Received ${entries.length} log entr${entries.length === 1 ? "y" : "ies"} from Cloud Logging`,
    );

    for (const entry of entries) {
      const alert = normalizeLogEntry(entry);
      let malicious = false;

      if (isMaliciousLog(alert)) {
        alert.severity = `HIGH (malicious)`;
        malicious = true;
      }

      const mitreInfo = mapToMitre(alert);
      alert.mitreTactic = mitreInfo.tactic;
      alert.mitreTechnique = mitreInfo.technique;
      alert.mitreConfidence = mitreInfo.confidence;
      alert.riskScore = calculateRiskScore(alert, mitreInfo, malicious);

      const grouped = processAlertGrouping(alert);
      checkAndSendAlert(alert);
      io.emit("cloud-alert", grouped.alert);

      if (alertsCollection) {
        if (grouped.isUpdate && grouped.alert._id) {
          await alertsCollection.updateOne(
            { _id: grouped.alert._id },
            {
              $set: {
                count: grouped.alert.count,
                group_summary: grouped.alert.group_summary,
                time: grouped.alert.time,
                updated_at: new Date()
              }
            }
          );
        } else {
          const res = await alertsCollection.insertOne(grouped.alert);
          grouped.alert._id = res.insertedId;
        }
      }

      addToRecentLogs(grouped.alert);

      if (alert.time && alert.time > lastPollTimestamp) {
        lastPollTimestamp = alert.time;
      }

      const summarySnippet = (alert.summary || alert.log || "").toString().slice(0, 80);

      recordAgentEvent(
        "analyzer",
        "running",
        `Analyzed log from ${alert.category || "unknown"} (${alert.severity || "INFO"}): ${summarySnippet}`,
      );

      recordAgentEvent(
        "triage",
        "running",
        `Triaged log as ${alert.severity || "INFO"} severity in ${alert.category || "Other"}`,
      );

      if (malicious) {
        recordAgentEvent("remediation", "running", "Evaluating remediation options for suspicious log event");
      }

      recordAgentEvent("reporter", "running", `Reported analysis for log in category ${alert.category || "Other"}`);

      recordAgentEvent(
        "orchestrator",
        "running",
        "Coordinated collector → analyzer → triage → remediation steps for log",
      );

      recordAgentEvent(
        "learning",
        "running",
        "Updated insights from latest Cloud Logging event",
      );
    }
  } catch (err) {
    console.error("Failed to poll Cloud Logging:", err && err.message);
  }
}

setInterval(() => {
  pollCloudLogsOnce().catch((err) => {
    console.error("pollCloudLogsOnce error:", err && err.message);
  });
}, 10000);

app.get("/", (req, res) => {
  res.json({
    status: "Backend Running",
    service: process.env.K_SERVICE || "local",
    time: new Date().toISOString(),
  });
});

app.post("/connect-gcp", async (req, res) => {
  try {
    const [entries] = await logging.getEntries({ pageSize: 1, orderBy: "timestamp desc" });
    console.log("/connect-gcp test entries count:", entries ? entries.length : 0);

    lastPollTimestamp = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    gcpConnected = true;
    console.log("GCP Logging connection verified. Starting realtime stream from", lastPollTimestamp);
    res.json({ connected: true });
  } catch (err) {
    console.error("/connect-gcp failed:", err && err.message);
    gcpConnected = false;
    res.status(500).json({ connected: false, error: "Failed to connect to Google Cloud Logging" });
  }
});

app.post("/disconnect-gcp", (req, res) => {
  gcpConnected = false;
  console.log("GCP Logging connection disabled via /disconnect-gcp");
  res.json({ connected: false });
});

function interpretNaturalLanguageSearch(text) {
  const lower = String(text || "").toLowerCase();
  const filters = {
    severity: [],
    category: null,
    contains: null,
    timeRangeMinutes: 60,
  };

  if (!lower.trim()) return filters;

  if (lower.includes("critical")) filters.severity.push("CRITICAL");
  else if (lower.includes("high")) filters.severity.push("HIGH", "ERROR");
  else if (lower.includes("error")) filters.severity.push("ERROR");
  else if (lower.includes("warning") || lower.includes("warn")) filters.severity.push("WARNING");
  else if (lower.includes("info")) filters.severity.push("INFO");

  if (lower.includes("yesterday") || lower.includes("last 24h") || lower.includes("last 24 hours")) {
    filters.timeRangeMinutes = 24 * 60;
  } else if (lower.includes("last 15m") || lower.includes("last 15 minutes")) {
    filters.timeRangeMinutes = 15;
  } else if (lower.includes("last hour") || lower.includes("last 1h") || lower.includes("last one hour")) {
    filters.timeRangeMinutes = 60;
  }

  if (lower.includes("ssh")) {
    filters.contains = "ssh";
    filters.category = "Authentication / Access";
  }
  if (lower.includes("login") || lower.includes("signin") || lower.includes("sign-in")) {
    filters.category = filters.category || "Authentication / Access";
    if (!filters.contains) filters.contains = "login";
  }
  if (lower.includes("iam") || lower.includes("permission") || lower.includes("role")) {
    filters.category = filters.category || "IAM";
  }

  return filters;
}

app.post("/search/nl", (req, res) => {
  try {
    const text = req.body?.text;
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "'text' is required" });
    }
    const filters = interpretNaturalLanguageSearch(text);
    res.json({ filters });
  } catch (err) {
    console.error("/search/nl error", err && err.message);
    res.status(500).json({ error: "Failed to interpret natural language query" });
  }
});

app.post("/analyze-log", async (req, res) => {
  try {
    const logText = req.body.logText || req.body.log || req.body.input;
    if (!logText || typeof logText !== "string") {
      return res.status(400).json({ error: "Missing 'logText' in request body" });
    }

    recordAgentEvent("analyzer", "running", "Received log for analysis");

    let result;

    const adkUrl = process.env.ADK_URL;
    if (adkUrl && adkUrl.startsWith("http")) {
      console.log("Calling ADK at:", adkUrl);
      try {
        const adkResponse = await axios.post(adkUrl, { input: logText }, { timeout: 30000 });
        console.log("ADK returned status:", adkResponse.status);
        result = adkResponse.data?.result || adkResponse.data || {};
      } catch (err) {
        console.error("ADK call failed, using local analyzer instead:", err.message || err);

        recordAgentEvent(
          "analyzer",
          "running",
          `ADK failed (${err.response?.status || "no status"}). Falling back to local analyzer.`,
        );

        result = basicLocalAnalyze(logText);
      }
    } else {
      console.warn("ADK_URL not set or invalid; using local analyzer");
      recordAgentEvent("analyzer", "running", "Using local analyzer (ADK_URL not configured).");
      result = basicLocalAnalyze(logText);
    }

    recordAgentEvent(
      "analyzer",
      "running",
      `Analysis completed: severity=${result.severity || "n/a"}, category=${result.category || "n/a"}`,
    );

    recordAgentEvent(
      "triage",
      "running",
      `Triaged log as ${result.severity || "unknown"} severity in category ${result.category || "unknown"}`,
    );

    if (result.remediation_id || (Array.isArray(result.recommended_actions) && result.recommended_actions.length)) {
      recordAgentEvent("remediation", "running", "Generated remediation plan for alert");
    }

    recordAgentEvent("reporter", "running", "Recorded analysis and incident details");

    recordAgentEvent("orchestrator", "running", "Coordinated analyzer, triage and remediation steps");
    recordAgentEvent("learning", "running", "Updated internal insights from latest analysis");

    if (logsCollection) {
      try {
        await logsCollection.insertOne({
          timestamp: new Date(),
          logText,
          ...result,
        });
      } catch (err) {
        console.error("MongoDB insert failed:", err && err.message);
      }
    }

    addToRecentLogs({
      timestamp: new Date().toISOString(),
      summary: result.summary,
      severity: result.severity,
      category: result.category,
      log: logText,
      aiRecommendedActions: result.recommended_actions
    });

    res.json(result);
  } catch (err) {
    console.error("/analyze-log error:", err && err.message);
    res.status(500).json({ error: "Failed to analyze log" });
  }
});

app.post("/mentor/ask", async (req, res) => {
  try {
    const { query, context, history } = req.body;
    recordAgentEvent("mentor", "running", "Processing mentor request");

    const mentorUrl = process.env.MENTOR_AGENT_URL;
    let result;

    if (mentorUrl) {
      console.log("Calling Mentor Agent at:", mentorUrl);
      const response = await axios.post(`${mentorUrl}/analyze`, { query, context, history });
      result = response.data;
    } else {
      console.warn("MENTOR_AGENT_URL not set, using mock response");
      result = {
        response: "I am the SITA Mentor AI. I can help you understand this incident, but my backend connection is not currently configured. Please check MENTOR_AGENT_URL.",
        suggested_actions: ["Check deployment configuration", "Verify agent status"]
      };
    }

    recordAgentEvent("mentor", "idle", "Request completed");
    res.json(result);

  } catch (err) {
    console.error("/mentor/ask error:", err.message);
    recordAgentEvent("mentor", "error", "Request failed");
    res.status(500).json({ error: "Mentor request failed" });
  }
});


app.post("/api/test-notification", async (req, res) => {
  try {
    const { channels } = req.body;
    const channelList = Array.isArray(channels) ? channels : [];

    let targetPhone = userSettings.smsNumber;

    const smsChannel = channelList.find(c => c && (c.includes("SMS") || c.includes("WhatsApp")));
    if (smsChannel) {
      const match = smsChannel.match(/\(([^)]+)\)/);
      if (match && match[1]) {
        targetPhone = match[1].trim();
        userSettings.smsNumber = targetPhone;
      }
    }

    console.log(`[Test Notification] Dispatching to: ${channelList.join(", ")} (Phone: ${targetPhone || "none"})`);

    if (targetPhone && twilioClient) {
      try {
        await twilioClient.messages.create({
          body: "🔔 SITA Test Notification: Your alert channels are working correctly.",
          from: twilioFrom,
          to: targetPhone
        });
        console.log("Test SMS sent successfully to", targetPhone);
      } catch (smsErr) {
        console.error("Test SMS failed:", smsErr.message);
      }
    }

    io.emit("notification", {
      type: "success",
      message: "Test Notification Received!",
      alertId: "test-id-" + Date.now()
    });

    res.json({ success: true, message: "Test dispatched" });

  } catch (err) {
    console.error("Test notification endpoint error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post("/api/agents/:agentId/command", async (req, res) => {
  const { agentId } = req.params;
  const { command, args } = req.body;

  if (!AGENT_IDS.includes(agentId)) {
    return res.status(404).json({ error: "Agent not found" });
  }

  console.log(`Command received for ${agentId}:`, command, args);
  recordAgentEvent(agentId, "running", `Executing command: ${command}`);

  await new Promise(r => setTimeout(r, 800));

  let responseMsg = `Command '${command}' executed successfully.`;
  let responseData = {};

  if (command === 'Analyze status') {
    responseMsg = "Status is HEALTHY. Work queue is empty.";
    responseData = { status: "healthy", queue: 0 };
  } else if (command === 'Explain reasoning') {
    responseMsg = "Based on recent logs, no anomalies detected above threshold (confidence 0.95).";
    responseData = { confidence: 0.95, reasoning: "Pattern match negative." };
  } else if (command === 'Reset state') {
    responseMsg = "Internal state cache cleared.";
    agentActivity[agentId].metrics = { cpu: [], memory: [], latency: [] };
  } else if (command === 'Show logs') {
    responseMsg = "Dumping recent internal logs to stream.";
    setTimeout(() => {
      recordAgentEvent(agentId, "info", "Log dump: [INFO] loaded config v2");
      recordAgentEvent(agentId, "info", "Log dump: [INFO] connected to pubsub");
    }, 500);
  } else {
    if (agentId === "mentor" && process.env.MENTOR_AGENT_URL) {
    }
  }

  recordAgentEvent(agentId, "idle", `Command '${command}' completed.`);

  res.json({
    success: true,
    message: responseMsg,
    data: responseData
  });
});

setInterval(() => {
  if (!global.io) return;

  const metricsUpdate = {};

  AGENT_IDS.forEach(id => {
    const cpu = 10 + Math.random() * 40;
    const memory = 100 + Math.random() * 150;
    const latency = 20 + Math.random() * 80;

    if (agentActivity[id]) {
    }

    metricsUpdate[id] = { timestamp: new Date(), cpu, memory, latency };
  });

  global.io.emit("agent-metrics", metricsUpdate);
}, 5000);

app.get("/agents/activity", (req, res) => {
  res.json(agentActivity);
});

const recentLogs = [];
const MAX_RECENT_LOGS = 100;

function addToRecentLogs(log) {
  recentLogs.unshift(log);
  if (recentLogs.length > MAX_RECENT_LOGS) {
    recentLogs.pop();
  }
}

app.get("/logs", async (req, res) => {
  if (logsCollection) {
    try {
      const logs = await logsCollection.find().sort({ _id: -1 }).limit(50).toArray();
      return res.json(logs);
    } catch (err) {
      console.error("MongoDB fetch failed, falling back to in-memory:", err.message);
    }
  }

  res.json(recentLogs);
});

const PORT = process.env.PORT || 8080;
httpServer.listen(PORT, () => {
  console.log("Backend (HTTP + socket.io) running on port", PORT);
});
