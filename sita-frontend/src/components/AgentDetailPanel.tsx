import { useMemo, useState, type JSX } from "react";
import { sendAgentCommand } from "../api";
import { useAgentRealtimeStore, type AgentEvent } from "../state/useAgentRealtimeStore";
import AgentActivityStream from "./AgentActivityStream";
import AgentReasoningViewer from "./AgentReasoningViewer";
import AgentMetrics from "./AgentMetrics";
import AgentCommandBar from "./AgentCommandBar";

interface Props {
  agentId: string | null;
  onClose: () => void;
}

const EMPTY_REASONING = "Agent reasoning trace will appear here when available.";

function statusBadgeClasses(status: "idle" | "running" | "error"): string {
  if (status === "running") return "bg-emerald-900/60 text-emerald-200 border-emerald-500/60";
  if (status === "error") return "bg-rose-900/60 text-rose-200 border-rose-500/60";
  return "bg-slate-900/60 text-slate-200 border-slate-600";
}

const AgentDetailPanel = ({ agentId, onClose }: Props): JSX.Element | null => {
  const { agents, setMode } = useAgentRealtimeStore();
  const agent = agentId ? agents[agentId as keyof typeof agents] : undefined;
  const [autoScroll, setAutoScroll] = useState(true);

  const reasoning = useMemo(() => {
    if (!agent || !agent.events.length) return EMPTY_REASONING;
    const last = agent.events.slice(-8) as AgentEvent[];
    return last.map((e: AgentEvent) => `[${e.ts}] ${e.message}`).join("\n");
  }, [agent]);

  if (!agent || !agentId) return null;

  return (
    <aside className="fixed right-0 top-0 z-30 flex h-full w-full max-w-xl flex-col border-l border-slate-800 bg-slate-950/95 backdrop-blur">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-slate-950/95 px-4 py-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-100">{agent.name}</h2>
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] ${statusBadgeClasses(agent.status)}`}
            >
              {agent.status === "running" && "Running"}
              {agent.status === "idle" && "Idle"}
              {agent.status === "error" && "Error"}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Mode:
            <select
              value={agent.mode}
              onChange={(e) => setMode(agent.id, e.target.value as any)}
              className="ml-1 inline-flex h-6 rounded border border-slate-700 bg-slate-900 px-1 text-[11px] text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="normal">Normal</option>
              <option value="debug">Debug</option>
              <option value="verbose">Verbose</option>
            </select>
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <button
            type="button"
            className="rounded bg-slate-800 px-2 py-1 text-slate-100 hover:bg-slate-700"
          >
            Restart Agent
          </button>
          <button
            type="button"
            className="rounded bg-slate-800 px-2 py-1 text-slate-100 hover:bg-slate-700"
          >
            Show Metrics
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-600 text-slate-300 hover:bg-slate-800"
          >
            ×
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-auto px-4 py-3 space-y-3">
        <section>
          <AgentActivityStream
            events={agent.events}
            autoScroll={autoScroll}
            onToggleAutoScroll={() => setAutoScroll((v) => !v)}
          />
        </section>

        <section>
          <AgentReasoningViewer reasoningText={reasoning} />
        </section>

        <section className="grid grid-cols-1 gap-3 md:grid-cols-2 text-[11px] text-slate-200">
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/80 p-3">
            <h3 className="text-xs font-semibold text-slate-100">Current task</h3>
            <p className="text-[11px] text-slate-300">
              {agent.currentTask || "No task is currently running."}
            </p>
            {typeof agent.etaSeconds === "number" && (
              <p className="text-[11px] text-slate-400">ETA: {agent.etaSeconds}s</p>
            )}
            <div className="mt-1 h-1.5 w-full rounded-full bg-slate-900">
              <div className="h-full w-1/3 rounded-full bg-emerald-500 transition-all" />
            </div>
            <button
              type="button"
              className="mt-2 inline-flex items-center rounded bg-rose-700 px-2 py-1 text-[11px] text-rose-50 hover:bg-rose-600"
            >
              Cancel Task
            </button>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/80 p-3">
            <h3 className="text-xs font-semibold text-slate-100">Metrics</h3>
            <AgentMetrics metrics={agent.metrics} />
          </div>
        </section>
      </main>

      <div className="border-t border-slate-800 bg-slate-950/95 px-3 py-2">
        <AgentCommandBar
          mode={agent.mode}
          onModeChange={(m) => setMode(agent.id, m)}
          onSend={async (cmd) => {
            console.log("Send command to agent", agent.id, cmd);
            try {
              await sendAgentCommand(agent.id, cmd);
            } catch (err) {
              console.error("Failed to send command", err);
            }
          }}
          onClear={() => {
          }}
          onStop={() => {
            console.log("Stop agent", agent.id);
          }}
        />
      </div>
    </aside>
  );
};

export default AgentDetailPanel;
