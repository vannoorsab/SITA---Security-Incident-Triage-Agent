import Translate from "./Translate";
import type { AlertItem } from "./AlertsTable";

function IconClock({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconUser({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
}

type AlertDetailPanelProps = {
  alert: AlertItem | null;
  onClose: () => void;
};

function formatDuration(ms: number) {
  if (!ms || ms < 0) return "0s";
  const minutes = Math.floor((ms / (1000 * 60)) % 60);
  const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export default function AlertDetailPanel({ alert, onClose }: AlertDetailPanelProps) {
  if (!alert) return null;

  const status = alert.status || "NEW";
  const createdTime = alert.created_at || alert.time || alert.timestamp || new Date().toISOString();
  const startTimeMs = new Date(createdTime).getTime();
  const resolvedTimeMs = alert.resolved_at ? new Date(alert.resolved_at).getTime() : null;

  const timeOpenMs = resolvedTimeMs ? (resolvedTimeMs - startTimeMs) : (Date.now() - startTimeMs);
  const timeOpenStr = formatDuration(timeOpenMs);

  return (
    <div className="fixed inset-y-0 right-0 w-[500px] border-l border-white/10 bg-[#0B0F17] shadow-2xl z-50 flex flex-col font-sans animate-in slide-in-from-right duration-300">

      <div className="flex items-center justify-between border-b border-white/5 px-6 py-4 bg-white/5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-[10px] text-white/40 uppercase tracking-widest">
              ID: {String(alert._id || alert.id).slice(-6)}
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border 
                 ${status === "RESOLVED" ? "bg-emerald-950 text-emerald-400 border-emerald-800" :
                status === "ESCALATED" ? "bg-rose-950 text-rose-400 border-rose-800" :
                  status === "INVESTIGATING" ? "bg-sky-950 text-sky-400 border-sky-800" :
                    "bg-slate-800 text-slate-400 border-slate-700"
              }`}>
              {status}
            </span>
          </div>
          <h2 className="text-lg font-bold text-white leading-tight">
            {alert.category || "Security Alert"}
          </h2>
        </div>
        <button
          onClick={onClose}
          className="rounded-full p-2 text-white/40 hover:bg-white/10 hover:text-white"
        >
          <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        <div className="grid grid-cols-2 gap-4 rounded-xl border border-white/10 bg-white/5 p-4">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-white/40 font-bold">Time Open</label>
            <div className="flex items-center gap-2 mt-1 text-white font-mono text-lg">
              <IconClock className="w-4 h-4 text-sky-400" />
              {timeOpenStr}
            </div>
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-white/40 font-bold">Owner</label>
            <div className="flex items-center gap-2 mt-1 text-white text-sm truncate">
              <IconUser className="w-4 h-4 text-emerald-400" />
              <span className="truncate" title={alert.acknowledged_by || "Unassigned"}>
                {alert.acknowledged_by || "Unassigned"}
              </span>
            </div>
          </div>
          {alert.acknowledged_at && (
            <div className="col-span-2 border-t border-white/5 pt-3 mt-1 text-xs text-white/50 flex gap-4">
              <span>Ack: {new Date(alert.acknowledged_at).toLocaleTimeString()}</span>
              {alert.resolved_at && <span>Res: {new Date(alert.resolved_at).toLocaleTimeString()}</span>}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold text-sky-400 uppercase tracking-widest flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>
            AI Analysis
          </h3>
          <div className="rounded-lg bg-sky-950/20 border border-sky-500/20 p-4 text-sm text-sky-100/90 leading-relaxed shadow-[0_0_15px_rgba(14,165,233,0.1)]">
            <Translate text={alert.aiSummary || alert.summary || "No summary provided."} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-white/60 uppercase tracking-widest">MITRE Mapping</h3>
            <div className="rounded border border-white/10 bg-white/5 p-3 h-full">
              {alert.mitreTactic ? (
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-mono text-amber-500">{alert.mitreTactic}</span>
                  <span className="text-[10px] text-white/50">{alert.mitreTechnique || "Unknown Technique"}</span>
                </div>
              ) : (
                <span className="text-xs text-white/30 italic">Not mapped</span>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-white/60 uppercase tracking-widest">Predicted Impact</h3>
            <div className="rounded border border-white/10 bg-white/5 p-3 h-full flex items-center">
              <span className="text-xs text-white/70">
                {alert.riskScore && alert.riskScore > 70 ? "Critical Data Exposure Risk" : "Potential unauthorized access"}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold text-white/50 uppercase tracking-widest">Agent Reasoning</h3>
          <div className="rounded border border-white/10 bg-black/40 p-3 text-xs font-mono text-white/60 overflow-x-auto">
            <div className="flex flex-col gap-2">
              <div className="flex gap-2 text-emerald-500/80">
                <span>[Analyzer]</span>
                <span>Detected anomaly in log stream...</span>
              </div>
              {alert.agent_rationale && (
                <div className="flex gap-2 text-indigo-400/80">
                  <span>[Reasoning]</span>
                  <span>{alert.agent_rationale}</span>
                </div>
              )}
              <div className="flex gap-2 text-sky-500/80">
                <span>[Triage]</span>
                <span>Assigned severity based on baseline deviation...</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-4 border-t border-white/10">
          <details className="group">
            <summary className="cursor-pointer text-xs font-bold text-white/40 uppercase tracking-widest flex items-center hover:text-white/70 transition-colors">
              <span className="mr-2 group-open:rotate-90 transition-transform">▸</span>
              Raw Log Data
            </summary>
            <pre className="mt-3 overflow-x-auto rounded bg-black p-3 text-[10px] text-gray-400 font-mono scrollbar-hide">
              {JSON.stringify(alert, null, 2)}
            </pre>
          </details>
        </div>

      </div>

      <div className="border-t border-white/5 bg-[#0F131C] p-4 flex gap-3">
        <button
          className="flex-1 py-2 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-white hover:bg-white/10 transition-colors"
          onClick={onClose}
        >
          Close
        </button>
        {alert.status === 'NEW' && (
          <button className="flex-1 py-2 rounded-lg bg-sky-600 text-xs font-bold text-white hover:bg-sky-500 shadow-lg shadow-sky-900/40 transition-colors">
            Investigate
          </button>
        )}
      </div>
    </div>
  );
}
