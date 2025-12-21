import { useEffect, useMemo, useState, type JSX } from "react";
import { fetchLogs, nlSearch } from "../api";
import type { AnalysisResult } from "../types";
import LogDetailModal from "./LogDetailModal";

const PAGE_SIZE = 20;

const SEVERITIES = ["ALL", "DEFAULT", "DEBUG", "INFO", "WARNING", "ERROR", "HIGH", "CRITICAL"] as const;

import { socket } from "../socket";

export default function InstantTriage(): JSX.Element {
  const [logs, setLogs] = useState<AnalysisResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [keyword, setKeyword] = useState("");
  const [severity, setSeverity] = useState<string>("ALL");
  const [category, setCategory] = useState<string>("ALL");
  const [timeRangeMinutes, setTimeRangeMinutes] = useState<number | "all">(60);
  const [nlQuery, setNlQuery] = useState("");

  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AnalysisResult | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchLogs();
        setLogs(res.data || []);
      } catch (e: any) {
        console.warn("Historical logs fetch failed", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    function onCloudAlert(alert: AnalysisResult) {
      setLogs((prev) => [alert, ...prev]);
    }

    socket.on("cloud-alert", onCloudAlert);

    return () => {
      socket.off("cloud-alert", onCloudAlert);
    };
  }, []);



  const categories = useMemo(() => {
    const set = new Set<string>();
    logs.forEach((l) => {
      const c = (l.category as string | undefined) || "Other";
      set.add(c);
    });
    return Array.from(set).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const windowMs = timeRangeMinutes === "all" ? null : timeRangeMinutes * 60_000;

    return logs.filter((l) => {
      if (windowMs != null) {
        const tsRaw = (l.timestamp as string | undefined) || "";
        const ts = tsRaw ? Date.parse(tsRaw) : Number.NaN;
        if (!Number.isNaN(ts) && now - ts > windowMs) return false;
      }

      if (severity !== "ALL") {
        const sev = (l.severity as string | undefined)?.toUpperCase() || "";
        if (!sev.includes(severity)) return false;
      }

      if (category !== "ALL") {
        const c = (l.category as string | undefined) || "Other";
        if (c !== category) return false;
      }

      const q = keyword.trim().toLowerCase();
      if (q) {
        const haystack = `${l.summary || ""} ${l.category || ""} ${l.root_cause || ""} ${l.log || ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [logs, timeRangeMinutes, severity, category, keyword]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  async function runNlQuery() {
    if (!nlQuery.trim()) return;
    try {
      const { filters } = await nlSearch(nlQuery);
      if (Array.isArray(filters.severity) && filters.severity[0]) {
        setSeverity(filters.severity[0].toUpperCase());
      }
      if (typeof filters.contains === "string") {
        setKeyword(filters.contains);
      }
      if (typeof filters.category === "string" && filters.category) {
        setCategory(filters.category);
      }
      if (typeof filters.timeRangeMinutes === "number") {
        setTimeRangeMinutes(filters.timeRangeMinutes);
      }
    } catch (e: any) {
      setError(e?.response?.data?.error || e?.message || "Failed to interpret query");
    }
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <header className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-space text-lg md:text-xl font-semibold tracking-[0.18em] text-softWhite/95">
            INSTANT LOG TRIAGE
          </h1>
          <p className="mt-1 text-xs text-softWhite/60">
            Search, filter, and investigate incidents across your cloud log universe.
          </p>
        </div>
      </header>

      <section className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[rgba(8,15,30,0.92)] p-3 shadow-soft-glass backdrop-blur-2xl">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2 text-[11px]">
            <label className="flex min-w-[160px] flex-1 items-center gap-1 text-softWhite/80">
              <span className="text-[10px] uppercase tracking-[0.18em] text-softWhite/50">Keyword</span>
              <input
                type="text"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
                placeholder="ip, user, path, error message…"
                className="h-8 flex-1 rounded-full border border-cloudFog bg-[rgba(3,6,18,0.95)] px-2 text-[11px] text-softWhite placeholder:text-softWhite/40 focus:outline-none focus:ring-1 focus:ring-cyberAqua/80"
              />
            </label>

            <label className="flex items-center gap-1 text-softWhite/80">
              <span className="text-[10px] uppercase tracking-[0.18em] text-softWhite/50">Severity</span>
              <select
                value={severity}
                onChange={(e) => {
                  setSeverity(e.target.value);
                  setPage(1);
                }}
                className="h-8 rounded-full border border-cloudFog bg-[rgba(3,6,18,0.95)] px-2 text-[11px] text-softWhite focus:outline-none focus:ring-1 focus:ring-cyberAqua/80"
              >
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-1 text-softWhite/80">
              <span className="text-[10px] uppercase tracking-[0.18em] text-softWhite/50">Category</span>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="h-8 rounded-full border border-cloudFog bg-[rgba(3,6,18,0.95)] px-2 text-[11px] text-softWhite focus:outline-none focus:ring-1 focus:ring-cyberAqua/80"
              >
                <option value="ALL">All</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-1 text-softWhite/80">
              <span className="text-[10px] uppercase tracking-[0.18em] text-softWhite/50">Range</span>
              <select
                value={timeRangeMinutes}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "all") setTimeRangeMinutes("all");
                  else setTimeRangeMinutes(Number(val) || 60);
                  setPage(1);
                }}
                className="h-8 rounded-full border border-cloudFog bg-[rgba(3,6,18,0.95)] px-2 text-[11px] text-softWhite focus:outline-none focus:ring-1 focus:ring-cyberAqua/80"
              >
                <option value="15">Last 15m</option>
                <option value="60">Last 1h</option>
                <option value="1440">Last 24h</option>
                <option value="all">All</option>
              </select>
            </label>
          </div>
        </div>

        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <label className="flex flex-1 items-center gap-2 text-[11px] text-softWhite/80">
            <span className="whitespace-nowrap text-[10px] uppercase tracking-[0.18em] text-softWhite/50">
              Natural language
            </span>
            <input
              type="text"
              value={nlQuery}
              onChange={(e) => setNlQuery(e.target.value)}
              placeholder="e.g., show failed SSH attempts in last 24 hours"
              className="h-8 flex-1 rounded-full border border-cloudFog bg-[rgba(3,6,18,0.95)] px-3 text-[11px] text-softWhite placeholder:text-softWhite/40 focus:outline-none focus:ring-1 focus:ring-cyberAqua/80"
            />
          </label>
          <button
            type="button"
            onClick={runNlQuery}
            className="mt-1 inline-flex items-center justify-center rounded-full bg-[conic-gradient(from_160deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] px-4 py-1.5 text-[11px] font-semibold text-softWhite shadow-cosmic transition hover:brightness-110"
          >
            Interpret Query
          </button>
        </div>
      </section>

      <section className="flex flex-1 flex-col rounded-2xl border border-white/10 bg-[rgba(5,12,28,0.98)] p-3 shadow-soft-glass backdrop-blur-2xl">
        <header className="mb-2 flex items-center justify-between text-[11px] text-softWhite/70">
          <div>
            Results
            <span className="ml-1 font-semibold text-cyberAqua">{filtered.length}</span>
          </div>
          <div>
            Page
            <span className="mx-1 font-semibold">{currentPage}</span>
            of
            <span className="ml-1 font-semibold">{totalPages}</span>
          </div>
        </header>

        <div className="relative h-[420px] overflow-hidden rounded-xl border border-white/5 bg-[radial-gradient(circle_at_0%_0%,rgba(122,79,255,0.35)_0,transparent_55%),radial-gradient(circle_at_120%_120%,rgba(255,90,241,0.35)_0,transparent_55%),linear-gradient(to_bottom,#050816,#0A0F1F)]">
          <div className="absolute inset-0 overflow-y-auto">
            <table className="min-w-full text-left text-[11px] text-softWhite/90">
              <thead className="sticky top-0 z-10 bg-[rgba(7,13,32,0.96)]/90 backdrop-blur border-b border-white/10">
                <tr>
                  <th className="px-3 py-2 font-semibold">Time</th>
                  <th className="px-3 py-2 font-semibold">Severity</th>
                  <th className="px-3 py-2 font-semibold">Category</th>
                  <th className="px-3 py-2 font-semibold">Summary</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-softWhite/60">
                      Loading logs from the cloud universe…
                    </td>
                  </tr>
                )}
                {!loading && pageItems.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-softWhite/60">
                      No logs match the current filters.
                    </td>
                  </tr>
                )}
                {!loading &&
                  pageItems.map((log, index) => {
                    const uniqueSuffix = Math.random().toString(36).slice(2, 7);
                    const key = (log._id as string | undefined) || `${log.timestamp || "no-ts"}-${index}-${uniqueSuffix}`;
                    const sev = (log.severity as string | undefined) || "";
                    const sevUpper = sev.toUpperCase();
                    const sevClass =
                      sevUpper.includes("CRITICAL") || sevUpper.includes("HIGH")
                        ? "border-red-500/70 bg-red-600/20 text-red-200 shadow-[0_0_14px_rgba(239,68,68,0.8)]"
                        : sevUpper.includes("ERROR") || sevUpper.includes("WARN")
                          ? "border-amber-400/70 bg-amber-500/15 text-amber-200"
                          : sevUpper.includes("INFO") || sevUpper.includes("DEBUG")
                            ? "border-cyberAqua/60 bg-cyberAqua/15 text-cyberAqua"
                            : "border-cloudFog bg-white/5 text-softWhite/80";

                    return (
                      <tr
                        key={key}
                        onClick={() => setSelected(log)}
                        className="cursor-pointer border-b border-white/5 bg-white/5/0 transition hover:bg-[rgba(13,25,64,0.9)] hover:shadow-[0_0_26px_rgba(45,226,230,0.4)]"
                      >
                        <td className="px-3 py-2 align-top font-mono text-[10px] text-softWhite/60">
                          {log.timestamp ? new Date(log.timestamp as string).toLocaleString() : "—"}
                        </td>
                        <td className="px-3 py-2 align-top">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${sevClass}`}
                          >
                            {(sevUpper.includes("CRITICAL") || sevUpper.includes("HIGH")) && (
                              <span className="relative flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500/80" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-red-400" />
                              </span>
                            )}
                            {!sevUpper && <span className="h-1.5 w-1.5 rounded-full bg-softWhite/80" />}
                            <span>{sev || "UNKNOWN"}</span>
                          </span>
                        </td>
                        <td className="px-3 py-2 align-top text-softWhite/80">
                          {(log.category as string | undefined) || "—"}
                        </td>
                        <td className="px-3 py-2 align-top max-w-xl text-softWhite/95">
                          {log.summary || "Unlabeled event"}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>

        <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-softWhite/70">
          <div>
            Showing
            <span className="mx-1 font-semibold text-cyberAqua">
              {filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, filtered.length)}
            </span>
            of
            <span className="ml-1 font-semibold">{filtered.length}</span> logs
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-cloudFog bg-[rgba(3,6,18,0.95)] px-3 py-1 text-[10px] text-softWhite disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-full border border-cloudFog bg-[rgba(3,6,18,0.95)] px-3 py-1 text-[10px] text-softWhite disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </footer>

        {error && <p className="mt-2 text-[11px] text-red-400">{error}</p>}
      </section>

      <LogDetailModal log={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
