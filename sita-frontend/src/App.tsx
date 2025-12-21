import { useEffect, useState, type JSX } from "react";
import Dashboard from "./components/Dashboard";
import CosmicHome from "./components/CosmicHome";
import InstantTriage from "./components/InstantTriage";
import AgentConsole from "./components/AgentConsole";
import HomePage from "./components/HomePage";
import KnowledgeBasePage from "./components/KnowledgeBasePage";
import SettingsPage from "./components/SettingsPage";
import IncidentTimeline from "./components/IncidentTimeline";
import type { AnalysisResult } from "./types";
import { fetchLogs, connectToCloud, disconnectFromCloud } from "./api";

type View =
  | "home"
  | "dashboard"
  | "instantTriage"
  | "liveAlerts"
  | "agentActivity"
  | "incidentTimeline"
  | "knowledgeBase"
  | "settings";

function getInitialView(): View {
  // Always start on the informative Home page; other views become available after cloud connection.
  return "home";
}

function getInitialCloudConnected(): boolean {
  if (typeof window === "undefined") return false;
  const saved = window.localStorage.getItem("sita_cloudConnected");
  return saved === "true";
}

function getInitialCloudProjectId(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem("sita_cloudProjectId") ?? "";
}

function getInitialCloudLastUpdated(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("sita_cloudLastUpdated");
}

export default function App(): JSX.Element {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [view, setView] = useState<View>(getInitialView);
  const [cloudConnected, setCloudConnected] = useState(getInitialCloudConnected);
  const [connectingCloud, setConnectingCloud] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudSuccess, setCloudSuccess] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);

  const [cloudProjectId, setCloudProjectId] = useState(getInitialCloudProjectId);
  const [cloudLastUpdated, setCloudLastUpdated] = useState<string | null>(getInitialCloudLastUpdated);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await fetchLogs();
      setHistory(res.data || []);
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadHistory();
    // poll once every 30s to keep UI fresh during demos (optional)
    const t = setInterval(loadHistory, 30000);
    return () => clearInterval(t);
  }, []);

  // Persist view and cloudConnected so refresh keeps you on same section
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("sita_view", view);
  }, [view]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("sita_cloudConnected", cloudConnected ? "true" : "false");
  }, [cloudConnected]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("sita_cloudProjectId", cloudProjectId);
  }, [cloudProjectId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (cloudLastUpdated) window.localStorage.setItem("sita_cloudLastUpdated", cloudLastUpdated);
  }, [cloudLastUpdated]);

  const navItems: { id: View; label: string }[] = [
    { id: "dashboard", label: "Dashboard" },
    { id: "instantTriage", label: "Instant Log Triage" },
    { id: "liveAlerts", label: "Live Alerts" },
    { id: "agentActivity", label: "Agent Activity" },
    { id: "incidentTimeline", label: "Incident Timeline" },
    { id: "knowledgeBase", label: "Knowledge Base" },
    { id: "settings", label: "Settings" },
  ];

  return (
    <div className="min-h-screen bg-deepSpaceBlue text-softWhite font-body">
      <div className="mx-auto flex min-h-screen w-full flex-col gap-4 px-4 py-4 md:px-6">
        {/* Main content */}
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <header className="relative flex flex-col items-start justify-between gap-3 border-b border-white/10 bg-[radial-gradient(circle_at_0%_0%,rgba(45,226,230,0.2)_0,transparent_55%),radial-gradient(circle_at_100%_0,rgba(255,90,241,0.18)_0,transparent_55%),rgba(5,10,25,0.98)] px-4 py-3 md:flex-row md:items-center">
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyberAqua/60 to-transparent opacity-70" />
            <div className="flex w-full items-center gap-3 md:w-auto">
              {cloudConnected && (
                <button
                  type="button"
                  onClick={() => setNavOpen((v) => !v)}
                  className="group inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[rgba(3,6,18,0.95)] text-softWhite/80 shadow-[0_0_22px_rgba(15,23,42,0.9)] transition hover:bg-white/5 hover:border-cyberAqua/70"
                  aria-label={navOpen ? "Close navigation" : "Open navigation"}
                >
                  <span className="relative flex h-4 w-4 flex-col items-center justify-center gap-[3px]">
                    <span
                      className={`h-[1.5px] w-full rounded-full bg-cyberAqua transition-transform duration-200 group-hover:translate-y-0.5 group-hover:shadow-[0_0_8px_rgba(45,226,230,0.9)] ${navOpen ? "translate-y-[3px] rotate-[8deg]" : ""
                        } animate-pulse`}
                    />
                    <span
                      className={`h-[1.5px] w-full rounded-full bg-cyberAqua/80 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[0_0_8px_rgba(45,226,230,0.7)] ${navOpen ? "-translate-y-[3px] -rotate-[8deg]" : ""
                        } animate-pulse`}
                    />
                  </span>
                </button>
              )}
              <div>
                <h1 className="font-space text-xl md:text-2xl font-semibold tracking-[0.18em] text-softWhite/95">
                  <span className="bg-[conic-gradient(from_160deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] bg-clip-text text-transparent drop-shadow-[0_0_18px_rgba(10,23,46,1)]">
                    SITA
                  </span>
                  <span className="ml-2 text-softWhite/80">– Security Incident Triage Agent</span>
                </h1>
                <p className="mt-1 text-[11px] uppercase tracking-[0.28em] text-softWhite/60">
                  AI-powered real-time threat detection and analysis
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2 text-right text-[11px]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleCloudConnection}
                  disabled={connectingCloud}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium shadow-[0_0_18px_rgba(15,23,42,0.9)] transition ${cloudConnected
                    ? "bg-red-600/90 hover:bg-red-500 text-softWhite"
                    : "bg-[conic-gradient(from_150deg_at_0%_0%,#7A4FFF,#FF5AF1,#2DE2E6,#7A4FFF)] text-softWhite hover:brightness-110"
                    } disabled:opacity-60`}
                >
                  {cloudConnected ? "Disconnect from Cloud" : connectingCloud ? "Connecting to Cloud…" : "Connect to Cloud"}
                </button>
              </div>
              {cloudError && <div className="max-w-xs text-red-400">{cloudError}</div>}
              {cloudSuccess && !cloudError && <div className="max-w-xs text-emerald-400">{cloudSuccess}</div>}
            </div>
          </header>

          {cloudConnected && navOpen && (
            <div className="fixed inset-0 z-40 flex">
              <div className="h-full w-56 rounded-r-3xl border-r border-white/10 bg-[rgba(5,10,25,0.98)] p-3 shadow-soft-glass backdrop-blur-2xl">
                <div className="mb-4 px-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-softWhite/60">
                  SITA NAVIGATION
                </div>
                <nav className="flex flex-col gap-1 text-[13px]">
                  {navItems.map((item) => {
                    const active = item.id === view;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setView(item.id);
                          setNavOpen(false);
                        }}
                        className={`group flex items-center gap-2 rounded-full px-3 py-2 text-left transition ${active
                          ? "bg-[conic-gradient(from_160deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] text-softWhite shadow-cosmic"
                          : "text-softWhite/70 hover:bg-white/5 hover:translate-x-[2px]"
                          }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full shadow-[0_0_12px_rgba(45,226,230,0.9)] ${active ? "bg-cyberAqua" : "bg-softWhite/60"
                            }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
              <button
                type="button"
                className="flex-1"
                onClick={() => setNavOpen(false)}
                aria-label="Close navigation overlay"
              />
            </div>
          )}

          <main className="py-2 min-h-0 flex-1">
            {view === "home" && (
              <HomePage
                cloudConnected={cloudConnected}
                onConnect={handleToggleCloudConnection}
                onOpenDashboard={() => setView("dashboard")}
              />
            )}

            {view === "dashboard" &&
              (cloudConnected ? (
                <CosmicHome
                  analysis={analysis}
                  history={history}
                  loadingHistory={loadingHistory}
                  onRefreshHistory={loadHistory}
                  onAnalysisDone={(r) => {
                    setAnalysis(r ?? null);
                    loadHistory();
                  }}
                  onStartMonitoring={() => {
                    setView("instantTriage");
                  }}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-softWhite/80">
                  <p className="max-w-md text-center text-xs text-softWhite/70">
                    Connect your cloud project to unlock the live dashboard with agents, triage, and log history.
                  </p>
                  <button
                    type="button"
                    onClick={handleToggleCloudConnection}
                    className="rounded-full bg-[conic-gradient(from_150deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] px-5 py-2 text-xs font-semibold text-softWhite shadow-cosmic"
                  >
                    Connect to Cloud
                  </button>
                </div>
              ))}

            {view === "instantTriage" &&
              (cloudConnected ? (
                <InstantTriage />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-softWhite/80">
                  <p className="max-w-md text-center text-xs text-softWhite/70">
                    Connect your cloud project to use Instant Log Triage and search across your logs.
                  </p>
                  <button
                    type="button"
                    onClick={handleToggleCloudConnection}
                    className="rounded-full bg-[conic-gradient(from_150deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] px-5 py-2 text-xs font-semibold text-softWhite shadow-cosmic"
                  >
                    Connect to Cloud
                  </button>
                </div>
              ))}

            {view === "liveAlerts" &&
              (cloudConnected ? (
                <Dashboard />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-softWhite/80">
                  <p className="max-w-md text-center text-xs text-softWhite/70">
                    Connect your cloud project to see live alerts and streaming events.
                  </p>
                  <button
                    type="button"
                    onClick={handleToggleCloudConnection}
                    className="rounded-full bg-[conic-gradient(from_150deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] px-5 py-2 text-xs font-semibold text-softWhite shadow-cosmic"
                  >
                    Connect to Cloud
                  </button>
                </div>
              ))}

            {view === "agentActivity" &&
              (cloudConnected ? (
                <AgentConsole />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-softWhite/80">
                  <p className="max-w-md text-center text-xs text-softWhite/70">
                    Connect your cloud project to inspect agent activity and reasoning traces.
                  </p>
                  <button
                    type="button"
                    onClick={handleToggleCloudConnection}
                    className="rounded-full bg-[conic-gradient(from_150deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] px-5 py-2 text-xs font-semibold text-softWhite shadow-cosmic"
                  >
                    Connect to Cloud
                  </button>
                </div>
              ))}

            {view === "incidentTimeline" &&
              (cloudConnected ? (
                <div className="h-full overflow-y-auto px-1">
                  <div className="mb-6">
                    <h2 className="font-space text-lg font-semibold tracking-wider text-softWhite">INCIDENT REPLAY & TIMELINE</h2>
                    <p className="text-xs text-slate-400">Chronological view of attack progression and security events.</p>
                  </div>
                  <IncidentTimeline incidents={history as any[]} />
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-softWhite/80">
                  <p className="max-w-md text-center text-xs text-softWhite/70">
                    Connect your cloud project to review incident timelines and investigations.
                  </p>
                  <button
                    type="button"
                    onClick={handleToggleCloudConnection}
                    className="rounded-full bg-[conic-gradient(from_150deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] px-5 py-2 text-xs font-semibold text-softWhite shadow-cosmic"
                  >
                    Connect to Cloud
                  </button>
                </div>
              ))}

            {view === "knowledgeBase" &&
              (cloudConnected ? (
                <KnowledgeBasePage />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-softWhite/80">
                  <p className="max-w-md text-center text-xs text-softWhite/70">
                    Connect your cloud project to access the knowledge base and SOC runbooks.
                  </p>
                  <button
                    type="button"
                    onClick={handleToggleCloudConnection}
                    className="rounded-full bg-[conic-gradient(from_150deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] px-5 py-2 text-xs font-semibold text-softWhite shadow-cosmic"
                  >
                    Connect to Cloud
                  </button>
                </div>
              ))}

            {view === "settings" && (
              <SettingsPage
                cloudConnected={cloudConnected}
                connectingCloud={connectingCloud}
                cloudProjectId={cloudProjectId}
                cloudLastUpdated={cloudLastUpdated}
                onConnectNewCloud={handleConnectNewCloud}
                onDisconnectCloud={handleDisconnectCloud}
                onUpdateCloudProjectId={(projectId) => setCloudProjectId(projectId)}
                onLogout={handleLogout}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );

  async function handleToggleCloudConnection(): Promise<void> {
    if (cloudConnected) {
      await handleDisconnectCloud();
    } else {
      await handleConnectNewCloud();
    }
  }

  async function handleConnectNewCloud(): Promise<void> {
    setConnectingCloud(true);
    setCloudError(null);
    setCloudSuccess(null);

    try {
      const res = await connectToCloud();
      if (res.data?.connected) {
        setCloudConnected(true);
        setCloudLastUpdated(new Date().toISOString());
        setCloudSuccess("Connected to Cloud successfully.");
        setView("dashboard");

        const maybeProjectId = (res.data?.projectId as string | undefined) ?? (res.data?.project_id as string | undefined);
        if (maybeProjectId) setCloudProjectId(maybeProjectId);
      } else {
        setCloudError(res.data?.error || "Failed to connect to Cloud");
      }
    } catch (e: any) {
      setCloudError(e?.response?.data?.error || e?.message || "Cloud operation failed");
    } finally {
      setConnectingCloud(false);
    }
  }

  async function handleDisconnectCloud(): Promise<void> {
    setConnectingCloud(true);
    setCloudError(null);
    setCloudSuccess(null);

    try {
      const res = await disconnectFromCloud();
      if (res.data?.connected === false || res.status === 200) {
        setCloudConnected(false);
        setCloudLastUpdated(new Date().toISOString());
        setCloudSuccess("Disconnected from Cloud successfully.");
        setView("home");
        setNavOpen(false);
      }
    } catch (e: any) {
      setCloudError(e?.response?.data?.error || e?.message || "Cloud operation failed");
    } finally {
      setConnectingCloud(false);
    }
  }

  function handleLogout(): void {
    try {
      window.localStorage.removeItem("sita_settings");
      window.localStorage.removeItem("sita_view");
      window.localStorage.removeItem("sita_cloudConnected");
      window.localStorage.removeItem("sita_cloudProjectId");
      window.localStorage.removeItem("sita_cloudLastUpdated");
    } catch {
      // ignore
    }

    setCloudConnected(false);
    setCloudProjectId("");
    setCloudLastUpdated(null);
    setCloudError(null);
    setCloudSuccess(null);
    setView("home");
    setNavOpen(false);
  }
}
