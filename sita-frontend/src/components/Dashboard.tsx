import { useEffect, useMemo, useState } from "react";
import AlertsTable from "./AlertsTable";
import AgentStatusPanel from "./AgentStatusPanel";
import AgentDetailsModal from "./AgentDetailsModal";
import AlertDetailPanel from "./AlertDetailPanel";
import { fetchAgentsActivity, nlSearch, type AgentsActivityResponse } from "../api";
import { socket } from "../socket";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import type { AgentStatus, AgentId } from "../types/agent";

const SEVERITY_FILTERS = ["DEFAULT", "DEBUG", "INFO", "WARNING", "ERROR", "HIGH", "CRITICAL"] as const;

const INITIAL_AGENTS: AgentStatus[] = [
  { id: "collector", label: "Collector", status: "idle" },
  { id: "analyzer", label: "Analyzer", status: "idle" },
  { id: "triage", label: "Triage", status: "idle" },
  { id: "remediation", label: "Remediation", status: "idle" },
  { id: "orchestrator", label: "Orchestrator", status: "idle" },
  { id: "reporter", label: "Reporter", status: "idle" },
  { id: "learning", label: "Learning", status: "idle" },
];

function mergeByName(
  prev: AgentStatus[],
  update: AgentStatus | AgentStatus[],
): AgentStatus[] {
  const updates = Array.isArray(update) ? update : [update];
  const map = new Map<AgentId, AgentStatus>();

  prev.forEach((a) => {
    map.set(a.id, a);
  });

  const nowIso = new Date().toISOString();
  updates.forEach((u) => {
    const existing = map.get(u.id) ?? {
      id: u.id,
      label: u.label,
      status: "idle" as const,
    };
    map.set(u.id, {
      ...existing,
      ...u,
      lastUpdated: u.lastUpdated ?? nowIso,
    });
  });

  return INITIAL_AGENTS.map((base) => map.get(base.id) ?? base);
}

export default function Dashboard() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [agents, setAgents] = useState<AgentStatus[]>(INITIAL_AGENTS);
  const [socketConnected, setSocketConnected] = useState(false);

  const [severityFilter, setSeverityFilter] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [timeRangeMinutes, setTimeRangeMinutes] = useState<number | "all">(60);
  const [categoryFilter, setCategoryFilter] = useState<string | "all">("all");

  const [selectedAgent, setSelectedAgent] = useState<AgentStatus | null>(null);
  const [selectedAgentEvents, setSelectedAgentEvents] = useState<string[]>([]);
  const [isAgentModalOpen, setIsAgentModalOpen] = useState(false);
  const [agentsActivity, setAgentsActivity] = useState<AgentsActivityResponse>({} as AgentsActivityResponse);
  const [selectedAlert, setSelectedAlert] = useState<any | null>(null);

  const [nlQuery, setNlQuery] = useState("");
  const [nlError, setNlError] = useState<string | null>(null);

  function handleAgentClick(agent: AgentStatus) {
    setSelectedAgent(agent);
    const activity = agentsActivity?.[agent.id];
    setSelectedAgentEvents(activity?.recentEvents ?? []);
    setIsAgentModalOpen(true);
  }

  useEffect(() => {
    if (!socket.connected) socket.connect();

    socket.on("connect", () => setSocketConnected(true));
    socket.on("disconnect", () => setSocketConnected(false));

    socket.on("cloud-alert", (a: any) => {
      setAlerts((prev) => {
        if (prev.some(existing => existing._id === a._id || existing.id === a._id)) {
          return prev;
        }
        const item = { ...a, timestamp: a.timestamp || new Date().toISOString() };
        return [item, ...prev].slice(0, 300);
      });
    });

    socket.on("agent-status", (payload: AgentStatus | AgentStatus[]) => {
      setAgents((prev) => mergeByName(prev, payload));
    });

    socket.on("alert-update", (updatedAlert: any) => {
      setAlerts((prev) =>
        prev.map(a => (a._id === updatedAlert._id || a.id === updatedAlert._id) ? { ...a, ...updatedAlert } : a)
      );
    });

    socket.on("notification", (payload: any) => {
      if (payload.type === "alert" && payload.alertId) {
        setAlerts(prev => {
          const exists = prev.find(a => a._id === payload.alertId);
          if (exists) {
            return prev.map(a => a._id === payload.alertId ? { ...a, count: payload.count, summary: payload.message.replace("Alert: ", "") } : a);
          } else {
            return [{
              _id: payload.alertId,
              summary: payload.message ? payload.message.replace("Alert: ", "") : "New Alert",
              severity: payload.severity || "INFO",
              status: "NEW",
              count: 1,
              timestamp: new Date().toISOString()
            }, ...prev];
          }
        });
      }
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("cloud-alert");
      socket.off("agent-status");
      socket.off("alert-update");
      socket.off("notification");
    };
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await fetchAgentsActivity();
        setAgentsActivity(data);
      } catch (err) {
      }
    }
    loadData();
  }, []);

  const eventsOverTime = useMemo(() => {
    const map = new Map<string, number>();
    alerts
      .slice()
      .reverse()
      .forEach((a) => {
        const key = new Date(a.timestamp || Date.now()).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
        map.set(key, (map.get(key) || 0) + 1);
      });
    return Array.from(map.entries()).map(([time, count]) => ({ time, count }));
  }, [alerts]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    alerts.forEach((a) => {
      const c = a.category || "Other";
      map.set(c, (map.get(c) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [alerts]);

  const distinctCategories = useMemo(() => {
    const set = new Set<string>();
    alerts.forEach((a) => {
      const c = (a.category as string) || "Other";
      set.add(c);
    });
    return Array.from(set).sort();
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    const now = Date.now();
    const windowMs = timeRangeMinutes === "all" ? null : timeRangeMinutes * 60_000;

    return alerts.filter((a) => {
      if (windowMs != null) {
        const tsRaw = (a.time as string) || (a.timestamp as string) || "";
        const ts = tsRaw ? Date.parse(tsRaw) : Number.NaN;
        if (!Number.isNaN(ts) && now - ts > windowMs) {
          return false;
        }
      }

      if (severityFilter.length > 0) {
        const sev = (a.severity as string | undefined)?.toUpperCase() || "";
        if (!severityFilter.some((s) => sev.includes(s))) {
          return false;
        }
      }

      if (categoryFilter !== "all") {
        const cat = (a.category as string | undefined) || "Other";
        if (cat !== categoryFilter) return false;
      }

      const q = searchTerm.trim().toLowerCase();
      if (q) {
        const haystack = `${a.summary || ""} ${a.log || ""} ${a.category || ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [alerts, categoryFilter, searchTerm, severityFilter, timeRangeMinutes]);

  const mitreCounts = useMemo(() => {
    const map = new Map<string, number>();
    alerts.forEach((a) => {
      const t = (a.mitreTactic as string | undefined) || null;
      if (!t) return;
      map.set(t, (map.get(t) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [alerts]);

  const COLORS = ["#EF4444", "#F59E0B", "#3B82F6", "#10B981", "#8B5CF6", "#F97316", "#64748B"];

  async function runNlSearch() {
    if (!nlQuery.trim()) return;
    try {
      setNlError(null);
      const { filters } = await nlSearch(nlQuery);
      if (Array.isArray(filters.severity) && filters.severity.length) {
        setSeverityFilter(filters.severity);
      }
      if (typeof filters.contains === "string" && filters.contains) {
        setSearchTerm(filters.contains);
      }
      if (typeof filters.category === "string" && filters.category) {
        setCategoryFilter(filters.category);
      }
      if (typeof filters.timeRangeMinutes === "number") {
        setTimeRangeMinutes(filters.timeRangeMinutes);
      }
    } catch (err: any) {
      setNlError(err?.response?.data?.error || "Failed to interpret search");
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <header className="max-w-7xl mx-auto flex items-center justify-between">
        <h1 className="text-2xl font-bold">SITA Live Dashboard</h1>
        <div className="text-sm">
          <span className={`px-2 py-1 rounded ${socketConnected ? "bg-green-700" : "bg-rose-700"}`}>
            {socketConnected ? "Realtime: connected" : "Realtime: disconnected"}
          </span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-slate-900 p-4 shadow rounded">
          <div className="flex flex-col gap-3 mb-3">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
              <h2 className="font-semibold text-lg">Latest Alerts</h2>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="flex flex-wrap gap-1">
                  {SEVERITY_FILTERS.map((sev) => {
                    const active = severityFilter.includes(sev);
                    return (
                      <button
                        key={sev}
                        type="button"
                        className={`px-2 py-1 rounded border text-[11px] ${active
                          ? "bg-emerald-600 border-emerald-400 text-white"
                          : "bg-slate-800 border-slate-700 text-slate-200"
                          }`}
                        onClick={() => {
                          setSeverityFilter((prev) =>
                            prev.includes(sev) ? prev.filter((s) => s !== sev) : [...prev, sev],
                          );
                        }}
                      >
                        {sev}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1">
                  <label className="text-slate-400" htmlFor="sita-dashboard-search">
                    Search
                  </label>
                  <input
                    id="sita-dashboard-search"
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="keyword, IP, user, path…"
                    className="h-7 rounded border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="flex items-center gap-1">
                  <label className="text-slate-400" htmlFor="sita-dashboard-range">
                    Range
                  </label>
                  <select
                    id="sita-dashboard-range"
                    className="h-7 rounded border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    value={timeRangeMinutes}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "all") setTimeRangeMinutes("all");
                      else setTimeRangeMinutes(Number(val) || 15);
                    }}
                  >
                    <option value="15">Last 15m</option>
                    <option value="60">Last 1h</option>
                    <option value="1440">Last 24h</option>
                    <option value="all">All</option>
                  </select>
                </div>

                {distinctCategories.length > 0 && (
                  <div className="flex items-center gap-1">
                    <label className="text-slate-400" htmlFor="sita-dashboard-category">
                      Category
                    </label>
                    <select
                      id="sita-dashboard-category"
                      className="h-7 rounded border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value as string | "all")}
                    >
                      <option value="all">All</option>
                      {distinctCategories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
            <div className="mt-2 flex flex-col md:flex-row md:items-center gap-2 text-xs">
              <div className="flex-1 flex items-center gap-2">
                <span className="text-slate-400">Natural language:</span>
                <input
                  type="text"
                  value={nlQuery}
                  onChange={(e) => setNlQuery(e.target.value)}
                  placeholder="e.g. show failed ssh attempts from yesterday"
                  className="flex-1 h-7 rounded border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={runNlSearch}
                  className="px-2 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-500"
                >
                  Ask SITA
                </button>
              </div>
              {nlError && <span className="text-xs text-rose-400">{nlError}</span>}
            </div>
          </div>

          <AlertsTable alerts={filteredAlerts} onSelectAlert={setSelectedAlert} />
        </section>

        <aside className="space-y-4">
          <div className="bg-slate-900 p-4 shadow rounded">
            <AgentStatusPanel agents={agents} onAgentClick={handleAgentClick} />
          </div>

          <div className="bg-slate-900 p-4 shadow rounded space-y-4">
            <div>
              <h3 className="font-semibold">Events over time</h3>
              <div style={{ width: "100%", height: 180 }} className="mt-2 bg-slate-800 p-2 rounded">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <LineChart data={eventsOverTime}>
                    <XAxis dataKey="time" tick={{ fill: "#cbd5e1" }} />
                    <YAxis tick={{ fill: "#cbd5e1" }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#60a5fa" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h3 className="font-semibold">Category breakdown</h3>
              <div style={{ width: "100%", height: 220 }} className="mt-2 bg-slate-800 p-2 rounded">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={40}
                      outerRadius={70}
                      label
                    >
                      {categoryBreakdown.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h3 className="font-semibold">MITRE coverage</h3>
              <div className="mt-2 bg-slate-800 p-2 rounded max-h-40 overflow-auto">
                {mitreCounts.length === 0 ? (
                  <p className="text-xs text-slate-400">No MITRE-mapped events yet.</p>
                ) : (
                  <ul className="text-xs space-y-1">
                    {mitreCounts.map((m) => (
                      <li key={m.name} className="flex justify-between">
                        <span>{m.name}</span>
                        <span className="font-mono">{m.value}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="text-sm text-slate-400">
              <p>Total events: {alerts.length}</p>
              <p className="mt-1">Realtime shows incoming Pub/Sub push events (via backend socket.io).</p>
            </div>
          </div>
        </aside>
      </main>

      <AgentDetailsModal
        isOpen={isAgentModalOpen}
        onClose={() => {
          setIsAgentModalOpen(false);
          setSelectedAgent(null);
          setSelectedAgentEvents([]);
        }}
        agent={selectedAgent}
        recentEvents={selectedAgentEvents}
      />

      <AlertDetailPanel alert={selectedAlert} onClose={() => setSelectedAlert(null)} />
    </div>
  );
}
