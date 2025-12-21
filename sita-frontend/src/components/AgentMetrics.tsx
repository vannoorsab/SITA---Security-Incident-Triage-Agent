import React from "react";
import type { AgentMetricsSnapshot } from "../state/useAgentRealtimeStore";

interface Props {
  metrics: AgentMetricsSnapshot;
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (!values || values.length === 0) {
    return <div className="h-6 w-full rounded bg-slate-900" />;
  }
  const max = Math.max(...values, 1);
  return (
    <div className="flex h-6 w-full items-end gap-[2px] rounded bg-slate-900 px-1 py-0.5">
      {values.slice(-20).map((v, i) => (
        <span
          key={i}
          className={color}
          style={{ height: `${(v / max) * 100 || 4}%`, width: "3px" }}
        />
      ))}
    </div>
  );
}

export const AgentMetrics: React.FC<Props> = ({ metrics }) => {
  return (
    <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-200">
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span>CPU %</span>
        </div>
        <Sparkline values={metrics.cpu} color="bg-emerald-400" />
      </div>
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span>Memory %</span>
        </div>
        <Sparkline values={metrics.memory} color="bg-sky-400" />
      </div>
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span>Latency (ms)</span>
        </div>
        <Sparkline values={metrics.latencyMs} color="bg-amber-400" />
      </div>
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span>Tasks / min</span>
        </div>
        <Sparkline values={metrics.tasksPerMin} color="bg-violet-400" />
      </div>
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span>Success %</span>
        </div>
        <Sparkline values={metrics.successRate} color="bg-emerald-300" />
      </div>
    </div>
  );
};

export default AgentMetrics;
