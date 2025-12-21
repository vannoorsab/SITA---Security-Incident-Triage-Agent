import { useEffect, useState, type JSX } from "react";
import { io } from "socket.io-client";
import { BACKEND } from "../api";
import type { AgentStatus } from "../types/agent";
import AgentCard from "./AgentCard";
import { useAgentRealtimeStore, type AgentRealtimeState } from "../state/useAgentRealtimeStore";
import AgentDetailPanel from "./AgentDetailPanel";
import AgentActionModal from "./AgentActionModal";

const FORCE_POLLING = import.meta.env.VITE_FORCE_POLLING === "true";

const SOCKET_PATH = "/socket.io";

export const AgentGrid = (): JSX.Element => {
  const {
    agents,
    selectedAgentId,
    setSelectedAgent,
    upsertAgent,
  } = useAgentRealtimeStore();

  const [socketConnected, setSocketConnected] = useState(false);
  const [showActionModalFor, setShowActionModalFor] = useState<string | null>(null);

  useEffect(() => {
    const url = (BACKEND || "").replace(/\/+$/, "");
    const socket = io(url, {
      path: SOCKET_PATH,
      transports: FORCE_POLLING ? ["polling"] : ["websocket", "polling"],
    });

    socket.on("connect", () => setSocketConnected(true));
    socket.on("disconnect", () => setSocketConnected(false));

    socket.on("agent-status", (payload: AgentStatus | AgentStatus[]) => {
      const arr = Array.isArray(payload) ? payload : [payload];
      arr.forEach((a) => {
        upsertAgent({
          id: a.id,
          name: a.label,
          status: a.status,
          currentTask: a.currentTask,
        });
      });
    });

    return () => {
      try {
        socket.disconnect();
      } catch { }
    };
  }, [upsertAgent]);

  const agentList = Object.values(agents) as AgentRealtimeState[];

  return (
    <div className="flex h-full flex-col gap-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-100">SITA Agents</h1>
          <p className="text-xs text-slate-400">
            Real-time view of Collector, Analyzer, Triage, Remediation, Orchestrator, Reporter, and Learning agents.
          </p>
        </div>
        <div className="text-xs">
          <span className={`rounded-full px-2 py-1 ${socketConnected ? "bg-emerald-700 text-emerald-50" : "bg-rose-700 text-rose-50"}`}>
            {socketConnected ? "Realtime: connected" : "Realtime: disconnected"}
          </span>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agentList.map((agent) => (
          <AgentCard
            key={agent.id}
            agent={agent}
            onViewDetails={() => setSelectedAgent(agent.id)}
            onRunTask={() => setShowActionModalFor(agent.id)}
            onOpenConsole={() => setSelectedAgent(agent.id)}
            onViewLogs={() => setSelectedAgent(agent.id)}
          />
        ))}
      </div>

      <AgentDetailPanel
        agentId={selectedAgentId}
        onClose={() => setSelectedAgent(null)}
      />

      <AgentActionModal
        agentId={showActionModalFor}
        onClose={() => setShowActionModalFor(null)}
      />
    </div>
  );
};

export default AgentGrid;
