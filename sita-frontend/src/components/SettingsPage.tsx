import { useEffect, useMemo, useState, type JSX } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { fetchReportAlerts } from "../api";
import { useLanguageStore, type LanguageCode } from "../state/useLanguageStore";

type SettingsSectionId =
  | "cloud"
  | "notifications"
  | "agents"
  | "appearance"
  | "account"
  | "data"
  | "reports"
  | "about";

type ThemeId = "light" | "dark" | "universe";

type FontSizeId = "small" | "medium" | "large";

export interface SettingsPageProps {
  cloudConnected: boolean;
  connectingCloud: boolean;
  cloudProjectId: string;
  cloudLastUpdated: string | null;
  onConnectNewCloud: () => void;
  onDisconnectCloud: () => void;
  onUpdateCloudProjectId: (projectId: string) => void;
  onLogout: () => void;
}

const SECTIONS: { id: SettingsSectionId; label: string; description: string }[] = [
  { id: "cloud", label: "Cloud Connection", description: "Connect, disconnect, and validate your cloud link." },
  { id: "notifications", label: "Notifications", description: "Email, WhatsApp/SMS, and alert preferences." },
  { id: "agents", label: "Agents", description: "Enable/disable SITA agents and view status." },
  { id: "appearance", label: "Appearance", description: "Theme, accent color, and font sizing." },
  { id: "account", label: "User Account", description: "Profile, email, password, and logout." },
  { id: "data", label: "Data & Storage", description: "Retention policies and storage visibility." },
  { id: "reports", label: "Reports", description: "Generate and download security reports." },
  { id: "about", label: "About SITA", description: "What SITA is, how it works, and version." },
];

const AGENTS: { id: string; name: string; defaultEnabled: boolean; info: string }[] = [
  {
    id: "log-collector",
    name: "Log Collector",
    defaultEnabled: true,
    info: "Collects raw logs from connected cloud sources and forwards them into the SITA pipeline.",
  },
  {
    id: "event-normalizer",
    name: "Event Normalizer",
    defaultEnabled: true,
    info: "Normalizes log fields and formats into a consistent schema for downstream agents.",
  },
  {
    id: "threat-analyzer",
    name: "Threat Analyzer",
    defaultEnabled: true,
    info: "Detects suspicious patterns and identifies potential threats based on signals and context.",
  },
  {
    id: "severity-classifier",
    name: "Severity Classifier",
    defaultEnabled: true,
    info: "Assigns severity levels (Critical/Warning/Info) based on confidence and impact.",
  },
  {
    id: "triage-engine",
    name: "Triage Engine",
    defaultEnabled: true,
    info: "Prioritizes findings, groups related alerts, and produces an operator-friendly narrative.",
  },
  {
    id: "automated-remediator",
    name: "Automated Remediator",
    defaultEnabled: false,
    info: "Suggests and (when enabled) triggers automated remediation workflows and playbooks.",
  },
  {
    id: "alert-orchestrator",
    name: "Alert Orchestrator",
    defaultEnabled: true,
    info: "Routes alerts to notification channels and coordinates alert lifecycle management.",
  },
  {
    id: "report-generator",
    name: "Report Generator",
    defaultEnabled: true,
    info: "Generates incident summaries, timelines, and SOC-ready reports.",
  },
  {
    id: "learning-agent",
    name: "Learning Agent",
    defaultEnabled: true,
    info: "Learns from outcomes and feedback to improve prioritization and recommendations.",
  },
];

function formatTimestamp(ts: string | null): string {
  if (!ts) return "—";
  const parsed = Date.parse(ts);
  if (Number.isNaN(parsed)) return ts;
  return new Date(parsed).toLocaleString();
}

function clsx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

function Toggle({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
}): JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={clsx(
        "relative inline-flex h-6 w-11 items-center rounded-full border transition",
        disabled ? "opacity-60" : "hover:border-cyberAqua/70",
        checked ? "bg-cyberAqua/30 border-cyberAqua/70" : "bg-white/5 border-white/15",
      )}
    >
      <span
        className={clsx(
          "inline-block h-5 w-5 translate-x-0.5 rounded-full bg-softWhite shadow-[0_0_18px_rgba(233,237,255,0.25)] transition-transform",
          checked ? "translate-x-5 bg-cyberAqua shadow-[0_0_18px_rgba(45,226,230,0.55)]" : "",
        )}
      />
    </button>
  );
}

function Modal({ title, children, onClose }: { title: string; children: JSX.Element; onClose: () => void }): JSX.Element {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />
      <div className="relative w-[min(720px,calc(100vw-2rem))] rounded-3xl border border-white/10 bg-[rgba(5,10,25,0.98)] p-6 shadow-soft-glass">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-space text-sm font-semibold tracking-[0.18em] text-softWhite/90">{title}</h3>
            <p className="mt-1 text-[11px] text-softWhite/60">Agent information</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-softWhite/80 transition hover:bg-white/10"
          >
            Close
          </button>
        </div>
        <div className="mt-4 text-sm text-softWhite/75">{children}</div>
      </div>
    </div>
  );
}

export default function SettingsPage(props: SettingsPageProps): JSX.Element {
  const {
    cloudConnected,
    connectingCloud,
    cloudProjectId,
    cloudLastUpdated,
    onConnectNewCloud,
    onDisconnectCloud,
    onUpdateCloudProjectId,
    onLogout,
  } = props;

  const [active, setActive] = useState<SettingsSectionId>("cloud");

  const [emailEnabled, setEmailEnabled] = useState(true);
  const [emailAddress, setEmailAddress] = useState("soc@example.com");
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [smsNumber, setSmsNumber] = useState("+1 555 010 0000");
  const [notifyCritical, setNotifyCritical] = useState(true);
  const [notifyWarning, setNotifyWarning] = useState(true);
  const [notifyInfo, setNotifyInfo] = useState(false);
  const [testNotificationStatus, setTestNotificationStatus] = useState<string | null>(null);

  const [agentEnabled, setAgentEnabled] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    AGENTS.forEach((a) => {
      initial[a.id] = a.defaultEnabled;
    });
    return initial;
  });
  const [activeAgentModal, setActiveAgentModal] = useState<string | null>(null);

  const [theme, setTheme] = useState<ThemeId>("universe");
  const [accentColor, setAccentColor] = useState("#2DE2E6");
  const [fontSize, setFontSize] = useState<FontSizeId>("medium");
  const { language, setLanguage } = useLanguageStore();

  const [profileName, setProfileName] = useState("SITA Operator");
  const [accountEmail, setAccountEmail] = useState("operator@sita.local");
  const [accountStatus, setAccountStatus] = useState<string | null>(null);

  const [retentionDays, setRetentionDays] = useState(30);
  const [autoDelete, setAutoDelete] = useState(true);

  useEffect(() => {
    async function loadSettings() {
      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:8080";
        const res = await fetch(`${backendUrl}/api/settings`);
        if (!res.ok) throw new Error("Failed to fetch settings");
        const data = await res.json();

        if (typeof data.emailEnabled === "boolean") setEmailEnabled(data.emailEnabled);
        if (typeof data.emailAddress === "string") setEmailAddress(data.emailAddress);
        if (typeof data.smsEnabled === "boolean") setSmsEnabled(data.smsEnabled);
        if (typeof data.smsNumber === "string") setSmsNumber(data.smsNumber);
        if (typeof data.notifyCritical === "boolean") setNotifyCritical(data.notifyCritical);
        if (typeof data.notifyWarning === "boolean") setNotifyWarning(data.notifyWarning);
        if (typeof data.notifyInfo === "boolean") setNotifyInfo(data.notifyInfo);
      } catch (err) {
        console.error("Failed to load settings from backend", err);
      }
    }
    loadSettings();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:8080";
      fetch(`${backendUrl}/api/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailEnabled,
          emailAddress,
          smsEnabled,
          smsNumber,
          notifyCritical,
          notifyWarning,
          notifyInfo
        })
      }).catch(err => console.error("Failed to save settings", err));
    }, 500);

    return () => clearTimeout(timer);
  }, [
    emailEnabled,
    emailAddress,
    smsEnabled,
    smsNumber,
    notifyCritical,
    notifyWarning,
    notifyInfo
  ]);

  useEffect(() => {
    try {
      window.localStorage.setItem("sita_theme", JSON.stringify({ theme, accentColor, fontSize }));
    } catch { }
  }, [theme, accentColor, fontSize]);

  useEffect(() => {
    try {
      document.documentElement.dataset.sitaTheme = theme;
      document.documentElement.style.setProperty("--sita-accent", accentColor);
      document.documentElement.style.setProperty(
        "--sita-font-scale",
        fontSize === "small" ? "0.92" : fontSize === "large" ? "1.08" : "1",
      );
    } catch {
    }
  }, [theme, accentColor, fontSize]);

  const header = useMemo(() => {
    const s = SECTIONS.find((x) => x.id === active);
    return s ?? SECTIONS[0];
  }, [active]);

  const themePreviewClass =
    theme === "light"
      ? "bg-[linear-gradient(to_bottom,#FFFFFF,#EEF2FF)] text-slate-900"
      : theme === "dark"
        ? "bg-[linear-gradient(to_bottom,#0b1226,#070b18)] text-softWhite"
        : "bg-nebula-gradient text-softWhite";

  return (
    <div
      className={clsx(
        "flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/10 shadow-soft-glass backdrop-blur-2xl",
        themePreviewClass,
      )}
      style={{ transform: "translateZ(0)" }}
    >
      <div className="border-b border-white/10 bg-[rgba(5,10,25,0.55)] px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-space text-sm font-semibold tracking-[0.22em] text-softWhite/90">SETTINGS</h2>
            <p className="mt-1 text-[11px] text-softWhite/60">{header.description}</p>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-softWhite/70">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
              Cloud: {cloudConnected ? "Connected" : "Disconnected"}
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
              Last updated: {formatTimestamp(cloudLastUpdated)}
            </span>
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className="w-72 shrink-0 border-r border-white/10 bg-[rgba(5,10,25,0.65)] p-3">
          <div className="mb-2 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-softWhite/60">
            Categories
          </div>
          <nav className="flex flex-col gap-1">
            {SECTIONS.map((s) => {
              const isActive = s.id === active;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActive(s.id)}
                  className={clsx(
                    "group rounded-2xl px-3 py-2 text-left transition",
                    isActive
                      ? "bg-[conic-gradient(from_160deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] text-softWhite shadow-cosmic"
                      : "border border-transparent text-softWhite/75 hover:bg-white/5 hover:text-softWhite",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-space text-[12px] font-semibold tracking-[0.14em]">
                        {s.label.toUpperCase()}
                      </div>
                      <div className={clsx("mt-0.5 text-[11px]", isActive ? "text-softWhite/90" : "text-softWhite/55")}>
                        {s.description}
                      </div>
                    </div>
                    <span
                      className={clsx(
                        "h-2.5 w-2.5 rounded-full transition",
                        isActive ? "bg-white shadow-[0_0_14px_rgba(255,255,255,0.6)]" : "bg-softWhite/40",
                      )}
                    />
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="min-h-0 flex-1 overflow-y-auto p-5">
          <div key={active} className="transition-opacity duration-200">
            {active === "cloud" && (
              <div className="grid gap-4 lg:grid-cols-2">
                <Card title="Cloud Connection Settings" subtitle="Manage your connected cloud project and credentials.">
                  <div className="grid gap-4">
                    <Row label="Connected status">
                      <StatusPill ok={cloudConnected} okText="Connected" badText="Disconnected" />
                    </Row>

                    <Row label="Cloud project ID">
                      <input
                        type="text"
                        value={cloudProjectId}
                        onChange={(e) => onUpdateCloudProjectId(e.target.value)}
                        placeholder="Enter project ID"
                        className="h-9 w-full rounded-2xl border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite placeholder:text-softWhite/40 focus:outline-none focus:ring-1 focus:ring-[color:var(--sita-accent)]"
                      />
                    </Row>

                    <Row label="Last updated time">
                      <div className="text-[12px] text-softWhite/80">{formatTimestamp(cloudLastUpdated)}</div>
                    </Row>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={onConnectNewCloud}
                        disabled={connectingCloud}
                        className="rounded-full bg-[conic-gradient(from_150deg_at_0%_0%,#7A4FFF,#FF5AF1,#2DE2E6,#7A4FFF)] px-4 py-2 text-[12px] font-semibold text-softWhite shadow-cosmic transition hover:brightness-110 disabled:opacity-60"
                      >
                        {connectingCloud ? "Connecting…" : "Connect New Cloud"}
                      </button>
                      <button
                        type="button"
                        onClick={onDisconnectCloud}
                        disabled={connectingCloud || !cloudConnected}
                        className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[12px] font-semibold text-softWhite/85 transition hover:bg-white/10 disabled:opacity-60"
                      >
                        Disconnect Cloud
                      </button>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-[rgba(3,6,18,0.75)] p-3 text-[11px] text-softWhite/65">
                      Tip: connect a new cloud project to enable live ingestion, triage, and alert routing.
                    </div>
                  </div>
                </Card>

                <Card title="Connection Health" subtitle="A quick, human-readable summary.">
                  <ul className="space-y-2 text-[12px] text-softWhite/80">
                    <li className="flex items-center justify-between gap-3">
                      <span className="text-softWhite/60">Auth</span>
                      <span className="font-semibold" style={{ color: "var(--sita-accent)" }}>
                        {cloudConnected ? "OK" : "Not Connected"}
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span className="text-softWhite/60">Project</span>
                      <span className="font-code text-[11px] text-softWhite/85">{cloudProjectId || "—"}</span>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span className="text-softWhite/60">Pipeline</span>
                      <span className="text-softWhite/80">Ready</span>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span className="text-softWhite/60">Last update</span>
                      <span className="text-softWhite/80">{formatTimestamp(cloudLastUpdated)}</span>
                    </li>
                  </ul>
                </Card>
              </div>
            )}

            {active === "notifications" && (
              <div className="grid gap-4 lg:grid-cols-2">
                <Card title="Email Notifications" subtitle="Configure email alerts for your SOC team.">
                  <div className="grid gap-3">
                    <Row label="Enable email">
                      <Toggle checked={emailEnabled} onChange={setEmailEnabled} label="Enable email notifications" />
                    </Row>
                    <Row label="Email address">
                      <input
                        type="email"
                        value={emailAddress}
                        onChange={(e) => setEmailAddress(e.target.value)}
                        className="h-9 w-full rounded-2xl border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite placeholder:text-softWhite/40 focus:outline-none focus:ring-1 focus:ring-[color:var(--sita-accent)]"
                      />
                    </Row>
                    <div className="text-[11px] text-softWhite/55">
                      Use a shared SOC inbox or distribution list for operational coverage.
                    </div>
                  </div>
                </Card>

                <Card title="WhatsApp / SMS Alerts" subtitle="Send urgent alerts to on-call responders.">
                  <div className="grid gap-3">
                    <Row label="Enable WhatsApp/SMS">
                      <Toggle checked={smsEnabled} onChange={setSmsEnabled} label="Enable SMS notifications" />
                    </Row>
                    <Row label="WhatsApp/SMS number">
                      <input
                        type="tel"
                        value={smsNumber}
                        onChange={(e) => setSmsNumber(e.target.value)}
                        className="h-9 w-full rounded-2xl border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite placeholder:text-softWhite/40 focus:outline-none focus:ring-1 focus:ring-[color:var(--sita-accent)]"
                      />
                    </Row>
                    <div className="text-[11px] text-softWhite/55">
                      Connect your messaging provider in the backend to deliver messages.
                    </div>
                  </div>
                </Card>

                <Card title="Alert Types" subtitle="Choose what alerts should trigger notifications.">
                  <div className="grid gap-3">
                    <Row label="Critical alerts">
                      <Toggle checked={notifyCritical} onChange={setNotifyCritical} label="Notify critical alerts" />
                    </Row>
                    <Row label="Warning alerts">
                      <Toggle checked={notifyWarning} onChange={setNotifyWarning} label="Notify warning alerts" />
                    </Row>
                    <Row label="Info alerts">
                      <Toggle checked={notifyInfo} onChange={setNotifyInfo} label="Notify info alerts" />
                    </Row>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const channels = [
                            emailEnabled ? `Email (${emailAddress})` : null,
                            smsEnabled ? `WhatsApp/SMS (${smsNumber})` : null,
                          ].filter(Boolean);

                          if (channels.length === 0) {
                            setTestNotificationStatus("Enable at least one channel to send a test notification.");
                            return;
                          }

                          setTestNotificationStatus("Dispatching test alert...");

                          try {
                            const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:8080";
                            await fetch(`${backendUrl}/api/test-notification`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ channels })
                            });
                            setTestNotificationStatus(`Request sent. Watch for the global alert toast.`);
                            window.setTimeout(() => setTestNotificationStatus(null), 5000);
                          } catch (err) {
                            setTestNotificationStatus("Failed to contact backend.");
                          }
                        }}
                        className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[12px] font-semibold text-softWhite/85 transition hover:bg-white/10"
                      >
                        Send Test Notification
                      </button>
                      {testNotificationStatus && (
                        <div className="mt-2 text-[11px] text-emerald-300">{testNotificationStatus}</div>
                      )}
                    </div>
                  </div>
                </Card>

                <Card title="Delivery Preview" subtitle="A fast summary of your current routing rules.">
                  <div className="space-y-2 text-[12px] text-softWhite/80">
                    <div className="rounded-2xl border border-white/10 bg-[rgba(3,6,18,0.75)] p-3">
                      <div className="text-[11px] uppercase tracking-[0.2em] text-softWhite/60">Channels</div>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-[12px] text-softWhite/80">
                        <li>Email: {emailEnabled ? emailAddress : "Disabled"}</li>
                        <li>WhatsApp/SMS: {smsEnabled ? smsNumber : "Disabled"}</li>
                      </ul>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[rgba(3,6,18,0.75)] p-3">
                      <div className="text-[11px] uppercase tracking-[0.2em] text-softWhite/60">Alert types</div>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-[12px] text-softWhite/80">
                        <li>Critical: {notifyCritical ? "On" : "Off"}</li>
                        <li>Warning: {notifyWarning ? "On" : "Off"}</li>
                        <li>Info: {notifyInfo ? "On" : "Off"}</li>
                      </ul>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {active === "agents" && (
              <div className="space-y-4">
                <Card title="Agents Settings" subtitle="Toggle SITA agents and review their status.">
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {AGENTS.map((a) => {
                      const enabled = agentEnabled[a.id] ?? false;
                      const status = !cloudConnected
                        ? "Waiting for cloud"
                        : enabled
                          ? "Running"
                          : "Stopped";

                      return (
                        <div
                          key={a.id}
                          className="group rounded-3xl border border-white/10 bg-white/5 p-4 shadow-[0_10px_45px_rgba(0,0,0,0.5)] backdrop-blur-2xl transition hover:-translate-y-1 hover:border-[color:var(--sita-accent)]"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="font-space text-[12px] font-semibold tracking-[0.18em] text-softWhite/90">
                                {a.name.toUpperCase()}
                              </div>
                              <div className="mt-1 text-[11px] text-softWhite/60">Status: {status}</div>
                            </div>
                            <Toggle
                              checked={enabled}
                              onChange={(next) => {
                                setAgentEnabled((prev) => ({ ...prev, [a.id]: next }));
                              }}
                              label={`Toggle ${a.name}`}
                            />
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            <StatusPill
                              ok={cloudConnected && enabled}
                              okText="Enabled"
                              badText={cloudConnected ? "Disabled" : "No Cloud"}
                            />
                            <button
                              type="button"
                              onClick={() => setActiveAgentModal(a.id)}
                              className="rounded-full border border-white/15 bg-[rgba(3,6,18,0.7)] px-3 py-1 text-[11px] text-softWhite/80 transition hover:bg-white/10"
                            >
                              View Agent Info
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                <Card title="Agent Notes" subtitle="Operational context for your team.">
                  <div className="text-[12px] text-softWhite/75">
                    <ul className="list-disc space-y-1 pl-4">
                      <li>Disabling an agent pauses its responsibilities without uninstalling the pipeline.</li>
                      <li>Some agents require a cloud connection to show live status.</li>
                      <li>Use “View Agent Info” to document responsibilities for on-call teams.</li>
                    </ul>
                  </div>
                </Card>

                {activeAgentModal && (
                  <Modal
                    title={AGENTS.find((a) => a.id === activeAgentModal)?.name ?? "Agent"}
                    onClose={() => setActiveAgentModal(null)}
                  >
                    <div>
                      <p className="text-sm text-softWhite/80">
                        {AGENTS.find((a) => a.id === activeAgentModal)?.info ?? ""}
                      </p>
                      <div className="mt-3 rounded-2xl border border-white/10 bg-[rgba(3,6,18,0.75)] p-3 text-[11px] text-softWhite/65">
                        Status is derived from your toggles and cloud connection. Integrate with backend telemetry for
                        real-time agent health.
                      </div>
                    </div>
                  </Modal>
                )}
              </div>
            )}

            {active === "appearance" && (
              <div className="grid gap-4 lg:grid-cols-2">
                <Card title="Theme" subtitle="Select the look and feel of the SITA console.">
                  <div className="grid gap-3">
                    <Row label="Theme">
                      <select
                        value={theme}
                        onChange={(e) => setTheme(e.target.value as ThemeId)}
                        className="h-9 w-full rounded-2xl border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite focus:outline-none focus:ring-1 focus:ring-[color:var(--sita-accent)]"
                      >
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                        <option value="universe">Universe (nebula)</option>
                      </select>
                    </Row>
                    <Row label="Accent color">
                      <div className="flex items-center gap-3">
                        <input
                          type="color"
                          value={accentColor}
                          onChange={(e) => setAccentColor(e.target.value)}
                          className="h-9 w-12 rounded-xl border border-white/10 bg-white/5"
                        />
                        <div className="font-code text-[11px] text-softWhite/80">{accentColor}</div>
                      </div>
                    </Row>
                    <Row label="Language">
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                        className="h-9 w-full rounded-2xl border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite focus:outline-none focus:ring-1 focus:ring-[color:var(--sita-accent)]"
                      >
                        <option value="en-US">English (US)</option>
                        <option value="es-ES">Spanish</option>
                        <option value="fr-FR">French</option>
                        <option value="de-DE">German</option>
                        <option value="ja-JP">Japanese</option>
                        <option value="zh-CN">Chinese (Simplified)</option>
                      </select>
                    </Row>
                    <Row label="Font size">
                      <select
                        value={fontSize}
                        onChange={(e) => setFontSize(e.target.value as FontSizeId)}
                        className="h-9 w-full rounded-2xl border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite focus:outline-none focus:ring-1 focus:ring-[color:var(--sita-accent)]"
                      >
                        <option value="small">Small</option>
                        <option value="medium">Medium</option>
                        <option value="large">Large</option>
                      </select>
                    </Row>

                    <div className="rounded-2xl border border-white/10 bg-[rgba(3,6,18,0.75)] p-3 text-[11px] text-softWhite/65">
                      Accent color and font size are stored locally and applied via CSS variables.
                    </div>
                  </div>
                </Card>

                <Card title="Preview" subtitle="See your theme changes instantly.">
                  <div
                    className="rounded-3xl border border-white/10 bg-[rgba(3,6,18,0.75)] p-4"
                    style={{
                      color: "var(--sita-accent)",
                      transform: "scale(var(--sita-font-scale))",
                      transformOrigin: "top left",
                    }}
                  >
                    <div className="font-space text-[12px] font-semibold tracking-[0.18em]">SITA ACCENT PREVIEW</div>
                    <p className="mt-2 text-[12px] text-softWhite/75" style={{ color: "rgba(233,237,255,0.75)" }}>
                      The accent affects highlights, focus rings, and emphasis. Universe theme uses the nebula background.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="rounded-full px-3 py-1 text-[11px]" style={{ background: "rgba(45,226,230,0.15)" }}>
                        Tag
                      </span>
                      <span className="rounded-full px-3 py-1 text-[11px]" style={{ background: "rgba(255,90,241,0.12)" }}>
                        Label
                      </span>
                      <span className="rounded-full px-3 py-1 text-[11px]" style={{ background: "rgba(122,79,255,0.14)" }}>
                        Chip
                      </span>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {active === "account" && (
              <div className="grid gap-4 lg:grid-cols-2">
                <Card title="User Account Settings" subtitle="Manage your profile and credentials.">
                  <div className="grid gap-3">
                    <Row label="Profile name">
                      <input
                        type="text"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="h-9 w-full rounded-2xl border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite focus:outline-none focus:ring-1 focus:ring-[color:var(--sita-accent)]"
                      />
                    </Row>
                    <Row label="Email">
                      <input
                        type="email"
                        value={accountEmail}
                        onChange={(e) => setAccountEmail(e.target.value)}
                        className="h-9 w-full rounded-2xl border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite focus:outline-none focus:ring-1 focus:ring-[color:var(--sita-accent)]"
                      />
                    </Row>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountStatus("Password reset link sent (demo).");
                          window.setTimeout(() => setAccountStatus(null), 3500);
                        }}
                        className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[12px] font-semibold text-softWhite/85 transition hover:bg-white/10"
                      >
                        Reset Password
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onLogout();
                        }}
                        className="rounded-full bg-red-600/90 px-4 py-2 text-[12px] font-semibold text-softWhite transition hover:bg-red-500"
                      >
                        Logout
                      </button>
                    </div>

                    {accountStatus && <div className="text-[11px] text-emerald-300">{accountStatus}</div>}
                  </div>
                </Card>

                <Card title="Security Tips" subtitle="Recommended operational defaults.">
                  <div className="text-[12px] text-softWhite/75">
                    <ul className="list-disc space-y-1 pl-4">
                      <li>Use MFA on your primary account.</li>
                      <li>Keep notification channels tested weekly.</li>
                      <li>Limit remediation privileges to approved operators.</li>
                    </ul>
                  </div>
                </Card>
              </div>
            )}

            {active === "data" && (
              <div className="grid gap-4 lg:grid-cols-2">
                <Card title="Data & Storage Settings" subtitle="Retention controls and visibility for logs.">
                  <div className="grid gap-3">
                    <Row label="Log retention days">
                      <input
                        type="number"
                        min={1}
                        max={3650}
                        value={retentionDays}
                        onChange={(e) => setRetentionDays(Number(e.target.value || 0) || 1)}
                        className="h-9 w-40 rounded-2xl border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite focus:outline-none focus:ring-1 focus:ring-[color:var(--sita-accent)]"
                      />
                    </Row>
                    <Row label="Data auto-delete">
                      <Toggle checked={autoDelete} onChange={setAutoDelete} label="Data auto delete" />
                    </Row>
                    <div className="text-[11px] text-softWhite/55">
                      Auto-delete removes older log records after the retention period.
                    </div>
                  </div>
                </Card>

                <Card title="Storage Usage" subtitle="A simple usage indicator (demo values).">
                  <StorageUsage usedGb={2.4} totalGb={10} />
                </Card>
              </div>
            )}

            {active === "reports" && (
              <div className="grid gap-4 lg:grid-cols-2">
                <Card title="Generate Report" subtitle="Download log data for a specific period.">
                  <ReportGenerator />
                </Card>
                <Card title="Report Information" subtitle="Details included in the generated report.">
                  <div className="space-y-3 text-[12px] text-softWhite/80">
                    <p>The report includes the following fields for each log/alert in the selected range:</p>
                    <ul className="list-disc pl-4 space-y-1">
                      <li>Log Name / ID</li>
                      <li>Attack Type (if detected)</li>
                      <li>Severity</li>
                      <li>Remediation Steps (if analyzed)</li>
                      <li>Payload (Summary)</li>
                    </ul>
                    <p className="mt-2 text-softWhite/60">
                      Note: Large time ranges may take longer to generate.
                    </p>
                  </div>
                </Card>
              </div>
            )}

            {active === "about" && (
              <div className="grid gap-4 lg:grid-cols-2">
                <Card title="About SITA" subtitle="What SITA is and how it works.">
                  <div className="space-y-3 text-[12px] text-softWhite/80">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-softWhite/60">What SITA is</div>
                      <p className="mt-1">
                        SITA (Security Incident Triage Agent) is an AI-driven console that helps teams understand, prioritize,
                        and respond to cloud security signals.
                      </p>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-softWhite/60">How SITA works</div>
                      <p className="mt-1">
                        SITA ingests logs, normalizes events, analyzes threats, assigns severity, and orchestrates alerts—so your
                        team can focus on the actions that matter.
                      </p>
                    </div>
                  </div>
                </Card>

                <Card title="Version" subtitle="Build metadata.">
                  <div className="space-y-2 text-[12px] text-softWhite/80">
                    <Row label="Version number">
                      <div className="font-code text-[11px] text-softWhite/85">0.0.0</div>
                    </Row>
                    <div className="rounded-2xl border border-white/10 bg-[rgba(3,6,18,0.75)] p-3 text-[11px] text-softWhite/65">
                      Replace the version string with your release pipeline output when deploying.
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle: string; children: JSX.Element }): JSX.Element {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[rgba(5,10,25,0.65)] p-5 shadow-soft-glass backdrop-blur-2xl">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_0%_0%,rgba(45,226,230,0.18)_0,transparent_55%),radial-gradient(circle_at_120%_120%,rgba(255,90,241,0.14)_0,transparent_55%)] opacity-70" />
      <div className="relative">
        <div>
          <h3 className="font-space text-[12px] font-semibold tracking-[0.2em] text-softWhite/90">{title.toUpperCase()}</h3>
          <p className="mt-1 text-[11px] text-softWhite/55">{subtitle}</p>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: JSX.Element }): JSX.Element {
  return (
    <div className="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
      <div className="text-[11px] uppercase tracking-[0.22em] text-softWhite/55">{label}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function StatusPill({ ok, okText, badText }: { ok: boolean; okText: string; badText: string }): JSX.Element {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold",
        ok
          ? "bg-emerald-500/20 text-emerald-200 border border-emerald-500/30"
          : "bg-red-500/20 text-red-200 border border-red-500/30",
      )}
    >
      <span className={clsx("h-1.5 w-1.5 rounded-full", ok ? "bg-emerald-300" : "bg-red-300")} />
      {ok ? okText : badText}
    </span>
  );
}

function StorageUsage({ usedGb, totalGb }: { usedGb: number; totalGb: number }): JSX.Element {
  const pct = totalGb <= 0 ? 0 : Math.min(100, Math.max(0, (usedGb / totalGb) * 100));
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-softWhite/55">Used</div>
          <div className="mt-1 font-space text-base font-semibold text-softWhite/90">
            {usedGb.toFixed(1)} GB <span className="text-softWhite/50">/ {totalGb.toFixed(0)} GB</span>
          </div>
        </div>
        <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-softWhite/70">
          {pct.toFixed(0)}%
        </div>
      </div>

      <div className="h-3 w-full overflow-hidden rounded-full border border-white/10 bg-white/5">
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct}%`,
            background: "linear-gradient(90deg, var(--sita-accent), rgba(255,90,241,0.85))",
            boxShadow: "0 0 20px rgba(45,226,230,0.35)",
          }}
        />
      </div>

      <div className="rounded-2xl border border-white/10 bg-[rgba(3,6,18,0.75)] p-3 text-[11px] text-softWhite/65">
        Storage usage display is a frontend preview; wire it to backend metrics for accurate usage.
      </div>
    </div>
  );
}

function ReportGenerator(): JSX.Element {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!startDate || !endDate) {
      setStatus("Please select both start and end dates.");
      return;
    }

    setIsGenerating(true);
    setStatus("Fetching data...");

    try {
      const res = await fetchReportAlerts(new Date(startDate).toISOString(), new Date(endDate).toISOString());
      const alerts = res.data.alerts || [];

      if (alerts.length === 0) {
        setStatus("No data found for the selected range.");
        setIsGenerating(false);
        return;
      }

      setStatus(`Generating PDF for ${alerts.length} records...`);

      const doc = new jsPDF();

      const title = `SITA Security Report`;
      const subtitle = `Range: ${startDate} to ${endDate}`;

      doc.setFontSize(18);
      doc.text(title, 14, 22);
      doc.setFontSize(11);
      doc.text(subtitle, 14, 30);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 36);

      const tableData = alerts.map((a: any) => [
        new Date(a.timestamp || a.created_at || a.time).toLocaleString(),
        a.category || a.sourceLogName || "Log",
        a.severity || "INFO",
        (a.mitreTactic || a.mitreTechnique) ? `${a.mitreTactic || ''} ${a.mitreTechnique ? `(${a.mitreTechnique})` : ''}` : "None",
        (a.aiRecommendedActions || []).join(", ") || "None",
        (a.summary || "").slice(0, 100)
      ]);

      autoTable(doc, {
        head: [['Time', 'Log Name', 'Severity', 'Attack', 'Remediation', 'Payload']],
        body: tableData,
        startY: 44,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [45, 226, 230] }
      });

      doc.save(`sita-report-${startDate}-to-${endDate}.pdf`);
      setStatus("Download started.");

    } catch (err: any) {
      console.error(err);
      setStatus(`Failed: ${err.message || String(err)}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="grid gap-3">
      <Row label="Start Date">
        <input
          type="datetime-local"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="h-9 w-full rounded-2xl border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite focus:outline-none focus:ring-1 focus:ring-[color:var(--sita-accent)]"
        />
      </Row>
      <Row label="End Date">
        <input
          type="datetime-local"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="h-9 w-full rounded-2xl border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite focus:outline-none focus:ring-1 focus:ring-[color:var(--sita-accent)]"
        />
      </Row>

      <Row label="Presets">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              const endStr = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
              const start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
              const startStr = new Date(start.getTime() - (start.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
              setStartDate(startStr);
              setEndDate(endStr);
            }}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-softWhite hover:bg-white/10 transition"
          >
            Last 24h
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              const endStr = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
              const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
              const startStr = new Date(start.getTime() - (start.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
              setStartDate(startStr);
              setEndDate(endStr);
            }}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-softWhite hover:bg-white/10 transition"
          >
            Last 7d
          </button>
        </div>
      </Row>

      <div className="pt-2">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={isGenerating}
          className="rounded-full bg-[conic-gradient(from_150deg_at_0%_0%,#7A4FFF,#FF5AF1,#2DE2E6,#7A4FFF)] px-4 py-2 text-[12px] font-semibold text-softWhite shadow-cosmic transition hover:brightness-110 disabled:opacity-60"
        >
          {isGenerating ? "Generating..." : "Download PDF Report"}
        </button>
        {status && (
          <div className={`mt-2 text-[11px] ${status.includes("Failed") || status.includes("Please") || status.includes("No data") ? "text-rose-300" : "text-emerald-300"}`}>
            {status}
          </div>
        )}
      </div>
    </div>
  );
}
