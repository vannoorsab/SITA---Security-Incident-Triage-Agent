import { useState, useEffect } from "react";
import Translate from "./Translate";
import { updateAlertStatus } from "../api";

export type AgentTraceEntry = {
  message?: string;
  status?: string;
  task_id?: string;
  timestamp?: string;
};

export type AlertItem = {
  id?: string;
  _id?: string;
  time?: string;
  timestamp?: string;
  category?: string;
  severity?: string;
  summary?: string;
  log?: string;
  plan_trace?: AgentTraceEntry[];
  remediation_id?: string;
  agent_confidence?: number;
  agent_rationale?: string;
  mitreTactic?: string | null;
  mitreTechnique?: string | null;
  mitreConfidence?: number;
  riskScore?: number;
  count?: number;
  group_summary?: string;
  mitre_attack_id?: string;
  sla_expires_at?: string | number | Date;
  status?: "NEW" | "INVESTIGATING" | "RESOLVED" | "ESCALATED";
  confidence_score?: number;
  created_at?: string;
  acknowledged_by?: string;
  acknowledged_at?: string;
  resolved_at?: string;
  [key: string]: unknown;
};

function sevClass(sev?: string) {
  if (!sev) return "bg-gray-500/30 text-gray-100";
  const s = sev.toLowerCase();
  if (s.includes("error") || s.includes("high")) return "bg-red-600 text-white";
  if (s.includes("warn") || s.includes("medium")) return "bg-amber-500 text-black";
  if (s.includes("info") || s.includes("informational")) return "bg-blue-600 text-white";
  return "bg-gray-600 text-white";
}

function useTimeElapsed(startTime?: string | Date, endTime?: string | Date) {
  const [elapsed, setElapsed] = useState("");

  useEffect(() => {
    if (!startTime) return;

    if (endTime) {
      const diff = new Date(endTime).getTime() - new Date(startTime).getTime();
      setElapsed(formatDuration(diff));
      return;
    }

    const interval = setInterval(() => {
      const diff = Date.now() - new Date(startTime).getTime();
      setElapsed(formatDuration(diff));
    }, 1000);

    setElapsed(formatDuration(Date.now() - new Date(startTime).getTime()));

    return () => clearInterval(interval);
  }, [startTime, endTime]);

  return elapsed;
}

function formatDuration(ms: number) {
  if (ms < 0) return "0s";
  const seconds = Math.floor((ms / 1000) % 60);
  const minutes = Math.floor((ms / (1000 * 60)) % 60);
  const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m ${seconds}s`;
}

const AlertRow = ({ a, onSelectAlert, onStatusChange }: { a: AlertItem, onSelectAlert?: (a: AlertItem) => void, onStatusChange: (id: string, s: "INVESTIGATING" | "RESOLVED") => void }) => {
  const rowKey = String(a._id || a.id);
  const status = a.status || "NEW";
  const createdTime = a.created_at || a.time || a.timestamp || new Date().toISOString();
  const timeOpen = useTimeElapsed(createdTime, a.resolved_at);

  const expiresAt = a.sla_expires_at ? new Date(a.sla_expires_at as string).getTime() : null;
  const now = Date.now();
  const slaDiff = expiresAt ? expiresAt - now : null;
  const isSlaBreached = slaDiff !== null && slaDiff < 0 && status !== "RESOLVED";

  return (
    <tr
      className={`cursor-pointer transition-colors border-b border-white/5 
            ${status === 'RESOLVED' ? 'bg-slate-900/50 opacity-70 grayscale-[0.5]' :
          isSlaBreached ? 'bg-rose-950/20 hover:bg-rose-900/30' :
            'odd:bg-slate-900 even:bg-slate-800 hover:bg-slate-700/80'}`}
      onClick={() => onSelectAlert?.(a)}
    >
      <td className="px-3 py-3 align-top min-w-[140px]">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-mono text-slate-300">
            {new Date(createdTime).toLocaleTimeString()}
          </span>
          <span className="text-[10px] text-slate-500">
            {new Date(createdTime).toLocaleDateString()}
          </span>
          <div className="flex items-center gap-2 mt-1">
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border 
                        ${status === "RESOLVED" ? "bg-emerald-950 text-emerald-400 border-emerald-800" :
                status === "ESCALATED" ? "bg-rose-950 text-rose-400 border-rose-800" :
                  status === "INVESTIGATING" ? "bg-sky-950 text-sky-400 border-sky-800" :
                    "bg-slate-800 text-slate-400 border-slate-700"
              }`}>
              {status}
            </span>
          </div>
        </div>
      </td>

      <td className="px-3 py-3 align-top">
        <span className={`px-2 py-1 rounded text-xs font-semibold ${sevClass(a.severity)}`}>
          {a.severity ?? "-"}
        </span>
      </td>

      <td className="px-3 py-3 align-top max-w-sm">
        <div className="flex flex-col gap-1.5">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            {a.category || "Unknown Event"}
          </div>
          <div className="text-sm font-medium text-slate-200 line-clamp-2">
            <Translate text={a.group_summary ?? a.summary ?? a.log ?? "-"} />
          </div>
          {(a.acknowledged_by && status !== "NEW") && (
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-1">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>{a.acknowledged_by}</span>
              {a.acknowledged_at && <span>at {new Date(a.acknowledged_at).toLocaleTimeString()}</span>}
            </div>
          )}
        </div>
      </td>


      <td className="px-3 py-3 align-top min-w-[120px]">
        <div className="flex flex-col gap-1 text-xs">
          <div className="flex justify-between text-slate-400">
            <span>Active:</span>
            <span className="font-mono text-softWhite">{timeOpen}</span>
          </div>
          {expiresAt && status !== "RESOLVED" && (
            <div className={`flex justify-between font-bold mt-1 ${isSlaBreached ? "text-rose-500 animate-pulse" : "text-amber-400"}`}>
              <span>SLA:</span>
              <span>{isSlaBreached ? "BREACHED" : formatDuration(slaDiff || 0)}</span>
            </div>
          )}
        </div>
      </td>

      <td className="px-3 py-3 align-top">
        <div className="flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
          {status === "NEW" && (
            <button
              onClick={() => onStatusChange(rowKey, "INVESTIGATING")}
              className="px-3 py-1 bg-sky-600/20 hover:bg-sky-600/40 text-sky-400 border border-sky-600/50 rounded text-xs font-semibold transition-colors"
            >
              Investigate
            </button>
          )}
          {status !== "RESOLVED" && (
            <button
              onClick={() => onStatusChange(rowKey, "RESOLVED")}
              className="px-3 py-1 bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 border border-emerald-600/50 rounded text-xs font-semibold transition-colors"
            >
              Resolve
            </button>
          )}
          {status === "RESOLVED" && (
            <span className="text-emerald-500/50 text-[10px] uppercase font-bold flex items-center justify-center border border-emerald-500/20 rounded py-1">
              Closed
            </span>
          )}
        </div>
      </td>
    </tr>
  );
};

const PAGE_SIZE = 10;

type AlertsTableProps = {
  alerts: AlertItem[];
  /** Optional callback used by the dashboard to open a drilldown panel. */
  onSelectAlert?: (alert: AlertItem) => void;
};

export default function AlertsTable({ alerts, onSelectAlert }: AlertsTableProps) {
  const [page, setPage] = useState(0);

  const pageCount = Math.max(1, Math.ceil((alerts?.length || 0) / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const startIndex = currentPage * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, alerts.length);
  const visibleAlerts = alerts.slice(startIndex, endIndex);

  const goPrev = () => {
    setPage((p) => Math.max(0, p - 1));
  };

  const goNext = () => {
    setPage((p) => Math.min(pageCount - 1, p + 1));
  };

  const handleStatusChange = async (id: string, newStatus: "INVESTIGATING" | "RESOLVED") => {
    try {
      await updateAlertStatus(id, newStatus, "analyst@sita.internal");
    } catch (err) {
      console.error("Failed to update status", err);
    }
  };

  return (
    <div className="overflow-auto rounded-md shadow bg-slate-900 text-slate-100 flex flex-col h-full">
      <table className="min-w-full divide-y divide-slate-700">
        <thead className="bg-slate-800 sticky top-0 z-10">
          <tr>
            <th className="px-3 py-3 text-left w-32 font-bold text-xs uppercase text-slate-400">Timestamp / Status</th>
            <th className="px-3 py-3 text-left w-24 font-bold text-xs uppercase text-slate-400">Severity</th>
            <th className="px-3 py-3 text-left font-bold text-xs uppercase text-slate-400">Incident Summary</th>
            <th className="px-3 py-3 text-left w-32 font-bold text-xs uppercase text-slate-400 text-center">Metrics</th>
            <th className="px-3 py-3 text-left w-32 font-bold text-xs uppercase text-slate-400">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {visibleAlerts && visibleAlerts.length ? (
            visibleAlerts.map((a) => (
              <AlertRow
                key={a._id || a.id}
                a={a}
                onSelectAlert={onSelectAlert}
                onStatusChange={handleStatusChange}
              />
            ))
          ) : (
            <tr>
              <td colSpan={5} className="p-8 text-center text-slate-500">
                No active alerts found.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {pageCount > 1 && (
        <div className="mt-auto flex items-center justify-between bg-slate-800 px-4 py-2 text-xs">
          <button
            onClick={goPrev}
            disabled={currentPage === 0}
            className="rounded px-2 py-1 hover:bg-slate-700 disabled:opacity-50"
          >
            Previous
          </button>
          <span>
            Page {currentPage + 1} of {pageCount}
          </span>
          <button
            onClick={goNext}
            disabled={currentPage === pageCount - 1}
            className="rounded px-2 py-1 hover:bg-slate-700 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
