import { useMemo, useState, useCallback, type JSX, type MouseEvent } from "react";
import LogAnalyzer from "./LogAnalyzer";
import type { AnalysisResult } from "../types";

const SEVERITY_FILTERS = ["ALL", "DEFAULT", "DEBUG", "INFO", "WARNING", "ERROR", "HIGH", "CRITICAL"] as const;

const PAGE_RANGES = [
  { label: "1–10", start: 0, end: 10 },
  { label: "10–30", start: 10, end: 30 },
  { label: "30–50", start: 30, end: 50 },
  { label: "50–100", start: 50, end: 100 },
];

export interface CosmicHomeProps {
  analysis: AnalysisResult | null;
  history: AnalysisResult[];
  loadingHistory: boolean;
  onRefreshHistory: () => void;
  onAnalysisDone: (result?: AnalysisResult) => void;
  onStartMonitoring: () => void;
}

function useMouseParallax() {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const onMouseMove = useCallback((e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setOffset({ x, y });
  }, []);

  return { offset, onMouseMove };
}

export default function CosmicHome(props: CosmicHomeProps): JSX.Element {
  const { analysis, history, loadingHistory, onRefreshHistory, onAnalysisDone, onStartMonitoring } = props;

  const [severityFilter, setSeverityFilter] = useState<string[]>([]);
  const [serviceFilter, setServiceFilter] = useState<string | "all">("all");
  const [timeRangeMinutes, setTimeRangeMinutes] = useState<number | "all">(60);
  const [searchTerm, setSearchTerm] = useState("");
  const [rangeIndex, setRangeIndex] = useState(0);

  const { offset, onMouseMove } = useMouseParallax();

  const services = useMemo(() => {
    const s = new Set<string>();
    history.forEach((h) => {
      const service = (h.service as string | undefined) || (h.source as string | undefined);
      if (service) s.add(service);
    });
    return Array.from(s).sort();
  }, [history]);

  const filteredHistory = useMemo(() => {
    const now = Date.now();
    const windowMs = timeRangeMinutes === "all" ? null : timeRangeMinutes * 60_000;

    return history.filter((h) => {
      if (windowMs != null) {
        const tsRaw = (h.timestamp as string | undefined) || "";
        const ts = tsRaw ? Date.parse(tsRaw) : Number.NaN;
        if (!Number.isNaN(ts) && now - ts > windowMs) return false;
      }

      if (severityFilter.length > 0 && !severityFilter.includes("ALL")) {
        const sev = (h.severity as string | undefined)?.toUpperCase() || "";
        if (!severityFilter.some((s) => sev.includes(s))) return false;
      }

      if (serviceFilter !== "all") {
        const service = ((h.service as string | undefined) || (h.source as string | undefined) || "").toString();
        if (service !== serviceFilter) return false;
      }

      const q = searchTerm.trim().toLowerCase();
      if (q) {
        const haystack = `${h.summary || ""} ${h.category || ""} ${h.root_cause || ""} ${h.log || ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [history, severityFilter, serviceFilter, timeRangeMinutes, searchTerm]);

  const activeRange = PAGE_RANGES[Math.min(rangeIndex, PAGE_RANGES.length - 1)];
  const pagedHistory = filteredHistory.slice(activeRange.start, activeRange.end);

  const handleOpenLogsClick = () => {
    const el = document.getElementById("sita-history-logs");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const parallaxLayerStyle = (factor: number) => ({
    transform: `translate3d(${offset.x * factor}px, ${offset.y * factor}px, 0)`,
  });

  return (
    <div
      className="relative min-h-full overflow-hidden bg-nebula-gradient text-left"
      onMouseMove={onMouseMove}
    >
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div
          className="absolute -inset-40 opacity-60 mix-blend-screen blur-3xl animate-nebula-drift"
          style={parallaxLayerStyle(40)}
        >
          <div className="h-full w-full bg-[radial-gradient(circle_at_10%_20%,rgba(140,77,245,0.7)_0,transparent_55%),radial-gradient(circle_at_80%_0,rgba(255,103,210,0.7)_0,transparent_55%),radial-gradient(circle_at_50%_90%,rgba(41,223,255,0.8)_0,transparent_55%)]" />
        </div>
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0,rgba(255,255,255,0.18)_0,transparent_55%),radial-gradient(circle_at_80%_100%,rgba(255,255,255,0.12)_0,transparent_55%)] opacity-30 mix-blend-screen animate-fog-drift"
          style={parallaxLayerStyle(-20)}
        />
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_1px_at_10%_20%,rgba(255,255,255,0.7)_0,transparent_40%),radial-gradient(circle_1px_at_30%_80%,rgba(255,255,255,0.7)_0,transparent_40%),radial-gradient(circle_2px_at_70%_30%,rgba(255,255,255,0.9)_0,transparent_40%),radial-gradient(circle_1px_at_90%_60%,rgba(255,255,255,0.7)_0,transparent_40%)] opacity-70 animate-twinkle"
          style={parallaxLayerStyle(10)}
        />
      </div>

      <section className="relative px-8 pt-10 pb-12 md:px-12 md:pt-14 md:pb-16 lg:px-16">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-center">
          <div className="relative z-10 max-w-xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-cloudFog px-4 py-1 text-xs font-medium tracking-[0.25em] text-auroraCyan backdrop-blur-xl">
              <span className="h-1.5 w-1.5 rounded-full bg-auroraCyan shadow-[0_0_12px_rgba(41,223,255,0.9)]" />
              LIVE CLOUD SOC
            </div>
            <h1 className="font-space text-3xl md:text-4xl lg:text-5xl font-semibold tracking-wide text-white drop-shadow-[0_0_18px_rgba(58,130,247,0.85)]">
              SITA — AI Security Incident Triage Agent
            </h1>
            <p className="max-w-lg text-sm md:text-base font-body text-slate-100/80">
              Real-time defense engines observing the cloud galaxy. Watch agents patrol your universe, triage incidents,
              and illuminate threats as constellations of data.
            </p>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onStartMonitoring}
                className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-[conic-gradient(from_140deg_at_10%_0,#8C4DF5,#FF67D2,#29DFFF,#3A82F7,#8C4DF5)] px-6 py-2.5 text-sm font-semibold text-white shadow-cosmic transition-transform duration-200 hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-auroraCyan/80"
              >
                <span className="absolute inset-[1px] rounded-full bg-slate-950/80" />
                <span className="relative flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-auroraCyan shadow-[0_0_12px_rgba(41,223,255,0.9)] animate-pulse" />
                  <span>Instant Log Triage →</span>
                </span>
              </button>
              <button
                type="button"
                onClick={handleOpenLogsClick}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-auroraCyan/60 bg-slate-950/40 px-5 py-2.5 text-sm font-medium text-auroraCyan shadow-[0_0_18px_rgba(41,223,255,0.35)] backdrop-blur-xl transition hover:bg-auroraCyan/10"
              >
                Open Log Explorer
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-slate-200/80">
              <span className="inline-flex items-center gap-2 rounded-full bg-slate-950/60 px-3 py-1 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                Real-time triage engine
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-slate-950/60 px-3 py-1 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.9)]" />
                Cloud-native log galaxy
              </span>
            </div>
          </div>

          <div className="relative mx-auto flex h-[260px] w-[260px] items-center justify-center overflow-visible md:h-[320px] md:w-[320px]">
            <div
              className="absolute inset-4 rounded-full border border-white/10 bg-slate-950/60 backdrop-blur-3xl shadow-[0_0_80px_rgba(15,23,42,1)]"
              style={parallaxLayerStyle(-18)}
            />
            <div
              className="absolute inset-0 rounded-full border border-auroraCyan/25 bg-gradient-to-tr from-nebulaPurple/55 via-slate-950 to-cosmicPink/45 shadow-bubble animate-glow-pulse"
              style={parallaxLayerStyle(12)}
            />

            <div
              className="absolute -top-4 left-1/2 h-11 w-11 -translate-x-1/2 rounded-full bg-auroraCyan/60 shadow-[0_0_28px_rgba(41,223,255,0.9)] backdrop-blur-xl animate-float"
              style={parallaxLayerStyle(10)}
            >
              <span className="flex h-full w-full items-center justify-center text-[11px] font-semibold text-slate-900">Triage</span>
            </div>
            <div
              className="absolute -bottom-4 left-[8%] h-10 w-10 rounded-full bg-starBlue/70 shadow-[0_0_26px_rgba(58,130,247,0.9)] backdrop-blur-xl animate-float-slow"
              style={parallaxLayerStyle(-12)}
            >
              <span className="flex h-full w-full items-center justify-center text-[10px] font-semibold text-slate-50">Collector</span>
            </div>
            <div
              className="absolute -bottom-6 right-[2%] h-12 w-12 rounded-full bg-cosmicPink/70 shadow-[0_0_26px_rgba(255,103,210,0.95)] backdrop-blur-xl animate-float"
              style={parallaxLayerStyle(16)}
            >
              <span className="flex h-full w-full items-center justify-center text-[10px] font-semibold text-slate-50">Remediate</span>
            </div>
            <div
              className="absolute top-[6%] -left-4 h-9 w-9 rounded-full bg-nebulaPurple/70 shadow-[0_0_24px_rgba(140,77,245,0.95)] backdrop-blur-xl animate-float-slow"
              style={parallaxLayerStyle(-8)}
            >
              <span className="flex h-full w-full items-center justify-center text-[10px] font-semibold text-slate-50">Analyze</span>
            </div>

            <div className="relative z-10 flex h-28 w-28 items-center justify-center rounded-full bg-slate-950/80 shadow-[0_0_40px_rgba(15,23,42,1)] backdrop-blur-2xl">
              <div className="flex flex-col items-center text-center">
                <span className="text-[11px] uppercase tracking-[0.18em] text-slate-300">Core</span>
                <span className="mt-1 font-space text-base font-semibold text-auroraCyan drop-shadow-[0_0_15px_rgba(41,223,255,0.9)]">
                  SITA
                </span>
                <span className="mt-1 text-[10px] text-slate-400">Universe Engine</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="sita-history-logs"
        className="relative border-t border-white/5 bg-gradient-to-b from-slate-950/60 via-slate-950/90 to-slate-950/95 px-8 py-10 md:px-12 lg:px-16"
      >
        <div className="relative z-10 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.25fr)]">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60 shadow-soft-glass backdrop-blur-3xl">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_0%_0%,rgba(58,130,247,0.45)_0,transparent_55%),radial-gradient(circle_at_100%_100%,rgba(255,103,210,0.4)_0,transparent_55%)] opacity-60" />
            <div className="relative p-5 sm:p-6">
              <h3 className="font-space text-sm font-semibold uppercase tracking-[0.22em] text-slate-200">
                Instant log triage
              </h3>
              <p className="mt-2 text-xs font-body text-slate-300">
                Paste a log line and watch SITA project it into the cloud galaxy – analyzed, triaged, and explained in seconds.
              </p>

              <div className="mt-4">
                <LogAnalyzer onDone={onAnalysisDone} />
              </div>

              {analysis && (
                <div className="mt-4 rounded-2xl border border-auroraCyan/40 bg-slate-950/80 p-4 text-xs text-slate-100 shadow-[0_0_25px_rgba(41,223,255,0.45)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-auroraCyan shadow-[0_0_14px_rgba(41,223,255,0.9)]" />
                      <span className="font-space text-[11px] uppercase tracking-[0.18em] text-slate-300">
                        Analysis result
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[11px]">
                      {analysis.severity && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2 py-1 text-amber-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                          {analysis.severity}
                        </span>
                      )}
                      {analysis.category && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2 py-1 text-sky-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                          {analysis.category}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    {analysis.summary && (
                      <div>
                        <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                          Summary
                        </div>
                        <p className="font-body text-[13px] leading-relaxed text-slate-100/90">{analysis.summary}</p>
                      </div>
                    )}

                    {analysis.recommended_actions && analysis.recommended_actions.length > 0 && (
                      <div>
                        <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                          Recommended actions
                        </div>
                        <ul className="list-disc space-y-1 pl-4 text-[13px] text-slate-200/90">
                          {analysis.recommended_actions.map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-space text-sm font-semibold uppercase tracking-[0.22em] text-slate-200">
                  History logs
                </h3>
                <p className="mt-1 text-xs font-body text-slate-400">
                  Paginated views of past incidents floating as soft glass cards in the log nebula.
                </p>
              </div>
              <button
                type="button"
                onClick={onRefreshHistory}
                className="inline-flex items-center gap-2 rounded-full border border-cloudFog bg-slate-950/60 px-3 py-1.5 text-[11px] font-medium text-slate-100 backdrop-blur-xl transition hover:bg-white/5"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                Refresh
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/70 p-3 text-[11px] shadow-soft-glass backdrop-blur-2xl">
              <div className="flex flex-wrap gap-1">
                {SEVERITY_FILTERS.map((sev) => {
                  const active = severityFilter.includes(sev) || (sev === "ALL" && severityFilter.length === 0);
                  return (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => {
                        if (sev === "ALL") {
                          setSeverityFilter([]);
                          return;
                        }
                        setSeverityFilter((prev) =>
                          prev.includes(sev) ? prev.filter((s) => s !== sev) : [...prev.filter((s) => s !== "ALL"), sev],
                        );
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 transition ${active
                          ? "border-auroraCyan/80 bg-auroraCyan/20 text-auroraCyan shadow-[0_0_16px_rgba(41,223,255,0.6)]"
                          : "border-cloudFog bg-slate-950/60 text-slate-200/80 hover:bg-white/5"
                        }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${sev === "HIGH" || sev === "CRITICAL"
                            ? "bg-rose-400"
                            : sev === "ERROR" || sev === "WARNING"
                              ? "bg-amber-300"
                              : sev === "DEBUG" || sev === "INFO"
                                ? "bg-sky-300"
                                : "bg-slate-300"
                          }`}
                      />
                      <span>{sev}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {services.length > 0 && (
                  <label className="flex items-center gap-1 text-slate-300">
                    <span className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Service</span>
                    <select
                      className="h-7 rounded-full border border-cloudFog bg-slate-950/70 px-2 text-[11px] text-slate-100 focus:outline-none focus:ring-1 focus:ring-auroraCyan/80"
                      value={serviceFilter}
                      onChange={(e) => setServiceFilter(e.target.value as string | "all")}
                    >
                      <option value="all">All</option>
                      {services.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="flex items-center gap-1 text-slate-300">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Range</span>
                  <select
                    className="h-7 rounded-full border border-cloudFog bg-slate-950/70 px-2 text-[11px] text-slate-100 focus:outline-none focus:ring-1 focus:ring-auroraCyan/80"
                    value={timeRangeMinutes}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "all") setTimeRangeMinutes("all");
                      else setTimeRangeMinutes(Number(val) || 60);
                    }}
                  >
                    <option value="15">Last 15m</option>
                    <option value="60">Last 1h</option>
                    <option value="1440">Last 24h</option>
                    <option value="all">All</option>
                  </select>
                </label>

                <label className="flex min-w-[160px] flex-1 items-center gap-1 text-slate-300">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Search</span>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="keyword, IP, user, pattern…"
                    className="h-7 flex-1 rounded-full border border-cloudFog bg-slate-950/70 px-2 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-auroraCyan/80"
                  />
                </label>
              </div>
            </div>

            <div className="relative min-h-[220px] overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70 p-4 shadow-soft-glass backdrop-blur-3xl">
              {loadingHistory ? (
                <div className="flex h-40 items-center justify-center text-xs text-slate-400">
                  Loading cosmic history…
                </div>
              ) : pagedHistory.length === 0 ? (
                <div className="flex h-40 items-center justify-center text-xs text-slate-400">
                  No incidents in this slice of the galaxy.
                </div>
              ) : (
                <div className="space-y-3 overflow-y-auto pr-1">
                  {pagedHistory.map((it) => (
                    <article
                      key={(it._id as string | undefined) || (it.timestamp as string | undefined) || Math.random().toString(36)}
                      className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-3 text-xs text-slate-100 shadow-[0_12px_40px_rgba(15,23,42,0.85)] backdrop-blur-2xl transition-transform duration-200 hover:-translate-y-1 hover:border-auroraCyan/60 hover:shadow-[0_14px_55px_rgba(41,223,255,0.65)]"
                    >
                      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_0%_0%,rgba(58,130,247,0.26)_0,transparent_55%),radial-gradient(circle_at_120%_120%,rgba(255,103,210,0.28)_0,transparent_55%)] opacity-0 transition-opacity duration-200 group-hover:opacity-70" />
                      <div className="relative flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                            {it.timestamp && (
                              <span className="font-mono text-[10px] text-slate-400">
                                {new Date(it.timestamp as string).toLocaleString()}
                              </span>
                            )}
                            {it.category && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/70 px-2 py-0.5 text-[10px] text-sky-300">
                                <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                                {it.category}
                              </span>
                            )}
                          </div>
                          <h4 className="font-body text-[13px] font-medium text-slate-50">
                            {it.summary || "Unlabeled event"}
                          </h4>
                          <div className="text-[11px] text-slate-300/85">
                            Severity: <span className="font-semibold text-amber-300">{it.severity || "—"}</span>
                            {((it.service as string | undefined) || (it.source as string | undefined)) && (
                              <span className="ml-2 text-slate-400">
                                · Service: {(it.service as string | undefined) || (it.source as string | undefined)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-0.5 flex flex-col items-end gap-1">
                          <div
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${(it.severity || "").toUpperCase().includes("HIGH") ||
                                (it.severity || "").toUpperCase().includes("CRITICAL")
                                ? "bg-rose-600/80 text-rose-50 shadow-[0_0_16px_rgba(248,113,113,0.8)]"
                                : (it.severity || "").toUpperCase().includes("ERROR") ||
                                  (it.severity || "").toUpperCase().includes("WARNING")
                                  ? "bg-amber-500/80 text-amber-50 shadow-[0_0_16px_rgba(251,191,36,0.8)]"
                                  : "bg-emerald-500/80 text-emerald-50 shadow-[0_0_16px_rgba(52,211,153,0.8)]"
                              }`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                            <span>{(it.severity as string | undefined) || "NORMAL"}</span>
                          </div>
                        </div>
                      </div>

                      {it.recommended_actions && (it.recommended_actions as string[]).length > 0 && (
                        <ul className="relative mt-2 list-disc space-y-1 pl-4 text-[11px] text-slate-200/90">
                          {(it.recommended_actions as string[]).slice(0, 2).map((a, idx) => (
                            <li key={idx}>{a}</li>
                          ))}
                          {(it.recommended_actions as string[]).length > 2 && <li>…</li>}
                        </ul>
                      )}
                    </article>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-300">
                <div>
                  Showing
                  <span className="mx-1 font-semibold text-auroraCyan">
                    {pagedHistory.length === 0 ? 0 : activeRange.start + 1}–
                    {Math.min(activeRange.end, filteredHistory.length)}
                  </span>
                  of
                  <span className="ml-1 font-semibold">{filteredHistory.length}</span> logs
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-full bg-slate-900/80 p-0.5 backdrop-blur">
                    {PAGE_RANGES.map((r, idx) => {
                      const active = idx === rangeIndex;
                      return (
                        <button
                          key={r.label}
                          type="button"
                          onClick={() => setRangeIndex(idx)}
                          className={`px-2.5 py-1 text-[10px] rounded-full transition ${active
                              ? "bg-auroraCyan/80 text-slate-900 shadow-[0_0_18px_rgba(41,223,255,0.8)]"
                              : "text-slate-200 hover:bg-slate-800/80"
                            }`}
                        >
                          {r.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={rangeIndex === 0}
                      onClick={() => setRangeIndex((i) => Math.max(0, i - 1))}
                      className="rounded-full border border-cloudFog bg-slate-900/80 px-2 py-1 text-[10px] text-slate-200 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={rangeIndex >= PAGE_RANGES.length - 1}
                      onClick={() => setRangeIndex((i) => Math.min(PAGE_RANGES.length - 1, i + 1))}
                      className="rounded-full border border-cloudFog bg-slate-900/80 px-2 py-1 text-[10px] text-slate-200 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-1 grid gap-3 text-[11px] md:grid-cols-3">
              <QuickLinkCard
                title="Log Explorer"
                description="Dive into the full log galaxy with filters, search, and deep drill-downs."
              />
              <QuickLinkCard
                title="Agent Dashboard"
                description="Watch each agent bubble with activity, status, and recent operations."
              />
              <QuickLinkCard
                title="Alerts Center"
                description="Review prioritized stars – HIGH and CRITICAL alerts shining brightest."
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

interface QuickLinkCardProps {
  title: string;
  description: string;
}

function QuickLinkCard({ title, description }: QuickLinkCardProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-950/80 p-3 text-xs text-slate-200 shadow-soft-glass backdrop-blur-2xl">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_0%_0%,rgba(58,130,247,0.26)_0,transparent_55%),radial-gradient(circle_at_120%_120%,rgba(41,223,255,0.22)_0,transparent_55%)] opacity-60" />
      <div className="relative space-y-1.5">
        <h4 className="font-space text-[12px] font-semibold tracking-[0.18em] text-auroraCyan/95">
          {title.toUpperCase()}
        </h4>
        <p className="font-body text-[11px] leading-relaxed text-slate-200/90">{description}</p>
      </div>
    </div>
  );
}
