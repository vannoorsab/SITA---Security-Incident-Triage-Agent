import React, { useState } from "react";

interface Props {
  reasoningText: string;
}

export const AgentReasoningViewer: React.FC<Props> = ({ reasoningText }) => {
  const [expanded, setExpanded] = useState(false);

  const snippet = reasoningText.slice(0, 600);

  function handleCopy() {
    void navigator.clipboard.writeText(reasoningText);
  }

  function handleDownload() {
    const blob = new Blob([JSON.stringify({ reasoning: reasoningText }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "agent-reasoning.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col rounded-lg border border-slate-800 bg-slate-950/80">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 text-xs text-slate-300">
        <span>Reasoning trace</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-100 hover:bg-slate-800"
          >
            Copy
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-100 hover:bg-slate-800"
          >
            Download JSON
          </button>
        </div>
      </div>
      <div className="max-h-48 overflow-auto px-3 py-2 text-[11px] font-mono text-slate-100">
        <pre className="whitespace-pre-wrap leading-snug">
          {expanded ? reasoningText : snippet}
        </pre>
      </div>
      {reasoningText.length > snippet.length && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="border-t border-slate-800 px-3 py-1 text-left text-[11px] text-emerald-400 hover:text-emerald-300"
        >
          {expanded ? "Collapse" : "Expand"} reasoning
        </button>
      )}
    </div>
  );
};

export default AgentReasoningViewer;
