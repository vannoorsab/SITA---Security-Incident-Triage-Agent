import type { JSX, MouseEvent } from "react";
import type { AgentId } from "../types/agent";

interface Props {
  agentId: string | null;
  onClose: () => void;
}

const ACTIONS: Record<AgentId, { label: string; description: string }[]> = {
  collector: [
    { label: "Pull new logs", description: "Trigger immediate log pull from all configured sources." },
    { label: "Refresh Pub/Sub subscription", description: "Re-subscribe to Pub/Sub topics and verify health." },
    { label: "Show ingestion stats", description: "Collect and display latest ingestion statistics." },
  ],
  analyzer: [
    { label: "Run anomaly detection", description: "Run anomaly detection across recent events." },
    { label: "Scan for high-risk patterns", description: "Search for known high-risk signatures in logs." },
    { label: "Classify recent logs", description: "Classify last N events by category and severity." },
  ],
  triage: [
    { label: "Prioritize alerts", description: "Re-score and sort open alerts by risk." },
    { label: "Re-score events", description: "Recalculate risk scores using updated models." },
    { label: "Categorize by MITRE", description: "Apply MITRE mapping to uncategorized events." },
  ],
  remediation: [
    { label: "Run containment script", description: "Execute safe containment playbooks for selected incidents." },
    { label: "Apply recommended fix", description: "Apply predefined remediation steps where safe." },
    { label: "Re-check resource status", description: "Verify current status of remediated resources." },
  ],
  orchestrator: [
    { label: "Execute playbook", description: "Run a full playbook for a selected incident." },
    { label: "Test rule logic", description: "Simulate alerts using current orchestration rules." },
  ],
  reporter: [
    { label: "Generate daily summary", description: "Create a daily incident and alert summary report." },
    { label: "Export incident report", description: "Export detailed incident report for sharing." },
  ],
  learning: [
    { label: "Train from last 1,000 logs", description: "Ingest latest logs to refine severity and risk models." },
    { label: "Improve severity model", description: "Tune severity classification based on feedback." },
  ],
};

function AgentActionModal({ agentId, onClose }: Props): JSX.Element | null {
  if (!agentId) return null;

  const typedId = agentId as AgentId;
  const actions = ACTIONS[typedId] ?? [];

  function handleRunAction(actionLabel: string) {
    const confirmed = window.confirm(`Run action "${actionLabel}" on agent ${typedId}?`);
    if (!confirmed) return;
    console.log("Run agent action", { agentId: typedId, action: actionLabel });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl p-5"
        onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Run task on {typedId}</h2>
            <p className="text-[11px] text-slate-400">Select a safe action to trigger on this agent.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-600 text-slate-300 hover:bg-slate-800"
          >
            ×
          </button>
        </header>

        <div className="space-y-3 max-h-80 overflow-auto">
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => handleRunAction(a.label)}
              className="flex w-full items-start gap-3 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left text-xs text-slate-100 hover:border-emerald-500 hover:bg-slate-800"
            >
              <span className="mt-0.5 h-6 w-6 rounded-full bg-slate-800 text-center text-base">⚙️</span>
              <span>
                <span className="block text-[11px] font-semibold text-slate-100">{a.label}</span>
                <span className="mt-0.5 block text-[11px] text-slate-400">{a.description}</span>
              </span>
            </button>
          ))}
        </div>

        <p className="mt-3 text-[10px] text-slate-500">
          All actions are simulated and safe; no real cloud resources are modified by this demo UI.
        </p>
      </div>
    </div>
  );
}

export default AgentActionModal;
