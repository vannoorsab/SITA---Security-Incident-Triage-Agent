import React from "react";
import type { AgentRealtimeState } from "../state/useAgentRealtimeStore";

interface Props {
  agent: AgentRealtimeState;
  onViewDetails: () => void;
  onRunTask: () => void;
  onOpenConsole: () => void;
  onViewLogs: () => void;
}

function statusColor(status: AgentRealtimeState["status"]): string {
  switch (status) {
    case "running":
      return "bg-emerald-500";
    case "error":
      return "bg-rose-500";
    default:
      return "bg-slate-400";
  }
}

export const AgentCard: React.FC<Props> = ({
  agent,
  onViewDetails,
  onRunTask,
  onOpenConsole,
  onViewLogs,
}) => {
  const latestAction = agent.latestAction || "Idle";

  return (
    <div
      className="relative flex flex-col rounded-xl border border-slate-700 bg-slate-900/80 p-4 shadow-sm transition-transform transition-shadow duration-200 hover:-translate-y-1 hover:shadow-2xl hover:border-emerald-500/80 hover:shadow-emerald-900/40 group"
    >
      <div className="pointer-events-none absolute inset-0 rounded-xl border border-emerald-500/0 group-hover:border-emerald-400/60 group-hover:shadow-[0_0_40px_rgba(16,185,129,0.35)] transition-all duration-300" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-sm font-semibold text-slate-100">
            {agent.name[0]}
            <span className="absolute -right-1 -bottom-1 flex h-3 w-3">
              <span className={`absolute inline-flex h-full w-full rounded-full ${statusColor(agent.status)} opacity-60 animate-ping`} />
              <span className={`relative inline-flex h-3 w-3 rounded-full ${statusColor(agent.status)}`} />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-100">{agent.name}</h3>
              <span
                className="inline-flex items-center rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-200"
              >
                {agent.status === "running" && "Active"}
                {agent.status === "idle" && "Idle"}
                {agent.status === "error" && "Error"}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Mode: <span className="text-slate-200 capitalize">{agent.mode}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="relative mt-3 overflow-hidden rounded bg-slate-800/70 px-2 py-1 text-[11px] text-slate-200">
        <div className="whitespace-nowrap animate-[scroll-x_18s_linear_infinite] group-hover:[animation-play-state:paused]">
          <span className="mr-2 text-slate-400">Latest:</span>
          <span>{latestAction}</span>
        </div>
      </div>

      <div className="mt-2 hidden text-[11px] text-slate-400 group-hover:block">
        <p>Last heartbeat: {new Date(agent.heartbeatAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</p>
        {agent.currentTask && <p>Current task: {agent.currentTask}</p>}
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
        <button
          type="button"
          onClick={onViewDetails}
          className="rounded bg-slate-800 px-2 py-1 text-slate-100 hover:bg-slate-700"
        >
          View Details
        </button>
        <button
          type="button"
          onClick={onRunTask}
          className="rounded bg-emerald-600 px-2 py-1 text-white hover:bg-emerald-500"
        >
          Run Task
        </button>
        <button
          type="button"
          onClick={onOpenConsole}
          className="rounded bg-slate-800 px-2 py-1 text-slate-100 hover:bg-slate-700"
        >
          Open Console
        </button>
        <button
          type="button"
          onClick={onViewLogs}
          className="rounded bg-slate-800 px-2 py-1 text-slate-100 hover:bg-slate-700"
        >
          View Logs
        </button>
      </div>
    </div>
  );
};

export default AgentCard;
