import React, { useRef, useEffect } from "react";

export type ActivityLog = {
  id: string;
  agentId: string;
  timestamp: string;
  message: string;
  type: "info" | "warning" | "error" | "success" | "reasoning";
  metadata?: Record<string, any>;
};

type Props = {
  logs: ActivityLog[];
  className?: string;
};

export default function AgentActivityStream({ logs, className = "" }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className={`flex flex-col h-full overflow-hidden rounded-xl border border-white/10 bg-black/20 ${className}`}>
      <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-softWhite/80">
          Live Activity Stream
        </h3>
        <span className="flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 font-mono text-xs">
        {logs.length === 0 ? (
          <div className="text-center text-softWhite/40 italic py-10">
            No recent activity recorded.
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="flex gap-3 group animate-fadeIn">
              <div className="w-16 shrink-0 text-softWhite/40 text-[10px] pt-1">
                {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>

              <div className="flex-1 border-l-2 border-white/5 pl-3 py-1 relative">
                <div className={`absolute -left-[5px] top-2 h-2 w-2 rounded-full border border-black 
                  ${log.type === 'error' ? 'bg-rose-500' :
                    log.type === 'warning' ? 'bg-amber-500' :
                      log.type === 'success' ? 'bg-emerald-500' :
                        log.type === 'reasoning' ? 'bg-purple-500' : 'bg-blue-400'}`}
                />

                <div className="flex items-baseline justify-between">
                  <span className={`font-semibold uppercase tracking-tight text-[10px] 
                    ${log.type === 'error' ? 'text-rose-400' :
                      log.type === 'warning' ? 'text-amber-400' :
                        log.type === 'success' ? 'text-emerald-400' :
                          log.type === 'reasoning' ? 'text-purple-400' : 'text-blue-400'}`}>
                    {log.agentId}
                  </span>
                </div>

                <p className={`mt-0.5 whitespace-pre-wrap leading-relaxed 
                  ${log.type === 'reasoning' ? 'text-softWhite/70 italic' : 'text-softWhite/90'}`}>
                  {log.message}
                </p>

                {log.metadata && Object.keys(log.metadata).length > 0 && (
                  <div className="mt-1 rounded bg-black/40 p-2 font-mono text-[10px] text-softWhite/60 overflow-x-auto">
                    {JSON.stringify(log.metadata, null, 2)}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
