import React, { useState } from "react";

interface Props {
  onSend: (command: string) => void;
  onClear: () => void;
  onStop: () => void;
  mode: "normal" | "debug" | "verbose";
  onModeChange: (mode: Props["mode"]) => void;
}

const SUGGESTIONS = [
  "Analyze latest log",
  "Run triage on open alerts",
  "Explain alert severity",
  "Summarize last 10 events",
];

export const AgentCommandBar: React.FC<Props> = ({
  onSend,
  onClear,
  onStop,
  mode,
  onModeChange,
}) => {
  const [text, setText] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-2 rounded-xl border border-emerald-500/70 bg-slate-950/90 px-3 py-2 text-xs shadow-[0_0_20px_rgba(16,185,129,0.4)]"
    >
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-emerald-400">SITA&gt;</span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Send a command to the selected agent..."
            className="h-7 w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
        </div>
        <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-slate-500">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setText(s)}
              className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] text-slate-200 hover:bg-slate-800"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <select
          value={mode}
          onChange={(e) => onModeChange(e.target.value as Props["mode"])}
          className="h-7 rounded border border-slate-700 bg-slate-900 px-2 text-[11px] text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="normal">Normal</option>
          <option value="debug">Debug</option>
          <option value="verbose">Verbose</option>
        </select>
        <button
          type="submit"
          className="rounded bg-emerald-600 px-2 py-1 text-[11px] text-white hover:bg-emerald-500"
        >
          Send
        </button>
        <button
          type="button"
          onClick={onClear}
          className="rounded bg-slate-800 px-2 py-1 text-[11px] text-slate-100 hover:bg-slate-700"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={onStop}
          className="rounded bg-rose-700 px-2 py-1 text-[11px] text-rose-50 hover:bg-rose-600"
        >
          Stop
        </button>
      </div>
    </form>
  );
};

export default AgentCommandBar;
