import { type JSX, type MouseEvent } from "react";
import type { AnalysisResult } from "../types";
import MentorAssistance from "./MentorAssistance";

interface Props {
  log: AnalysisResult | null;
  onClose: () => void;
}

export default function LogDetailModal({ log, onClose }: Props): JSX.Element | null {
  if (!log) return null;

  const occurredAt = (log.timestamp as string | undefined) || "";
  const severity = (log.severity as string | undefined) || "";
  const category = (log.category as string | undefined) || "";
  const agent = (log.agent as string | undefined) || "Threat Analyzer";

  const rawPayload = typeof log.log === "string" ? log.log : JSON.stringify(log.log ?? log, null, 2);
  const logKey = String((log._id as string | undefined) || (log.id as string | undefined) || occurredAt || log.summary || "log");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawPayload);
      console.log("Log payload copied to clipboard");
    } catch (e) {
      console.error("Failed to copy payload", e);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-3xl border border-white/15 bg-[rgba(5,10,25,0.98)] p-5 shadow-[0_30px_120px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
        style={{ height: "70vh" }}
        onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}
      >
        <header className="mb-3 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-space text-sm font-semibold uppercase tracking-[0.18em] text-softWhite/90">
              LOG DETAILS
            </h2>
            <p className="text-xs text-softWhite/70 break-all">
              {occurredAt || "Time unknown"}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-softWhite/80">
              {severity && (
                <span className="inline-flex items-center gap-1 rounded-full border border-cyberAqua/70 bg-cyberAqua/15 px-2 py-0.5 text-cyberAqua">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyberAqua" />
                  {severity}
                </span>
              )}
              {category && (
                <span className="inline-flex items-center gap-1 rounded-full border border-nebulaPurple/60 bg-nebulaPurple/20 px-2 py-0.5 text-softWhite/90">
                  <span className="h-1.5 w-1.5 rounded-full bg-nebulaPurple" />
                  {category}
                </span>
              )}
              {agent && (
                <span className="inline-flex items-center gap-1 rounded-full border border-galaxyPink/70 bg-galaxyPink/15 px-2 py-0.5 text-galaxyPink">
                  <span className="h-1.5 w-1.5 rounded-full bg-galaxyPink" />
                  Agent: {agent}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-full border border-cloudFog bg-[rgba(3,6,18,0.95)] px-3 py-1 text-softWhite hover:bg-white/5"
            >
              Copy payload
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-cloudFog text-softWhite hover:bg-white/10"
              aria-label="Close log details"
            >
              ×
            </button>
          </div>
        </header>

        <main className="grid h-[calc(70vh-3.25rem)] grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.1fr)]">
          <section className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[rgba(8,15,30,0.95)] p-3 text-xs text-softWhite shadow-soft-glass">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-space text-[11px] font-semibold uppercase tracking-[0.18em] text-softWhite/80">
                AI Summary
              </h3>
            </div>
            <div className="h-full space-y-3 overflow-y-auto pr-2">
              <div>
                <p className="text-[11px] text-softWhite/60">Summary</p>
                <p className="mt-1 text-[13px] leading-relaxed text-softWhite/95">
                  {log.summary || "No summary available for this event."}
                </p>
              </div>

              <div>
                <p className="text-[11px] text-softWhite/60">Why it happened</p>
                <p className="mt-1 text-[13px] leading-relaxed text-softWhite/95">
                  {log.root_cause || "Root cause not provided."}
                </p>
              </div>

              <MentorAssistance logKey={logKey} variant="helpOnly" />

              {Array.isArray(log.recommended_actions) && log.recommended_actions.length > 0 && (
                <div>
                  <p className="text-[11px] text-softWhite/60">Immediate actions</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[13px] text-softWhite/90">
                    {log.recommended_actions.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(log.prevention_steps) && log.prevention_steps.length > 0 && (
                <div>
                  <p className="text-[11px] text-softWhite/60">Prevention / hardening</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[13px] text-softWhite/90">
                    {log.prevention_steps.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(log.recommended_next_steps) && log.recommended_next_steps.length > 0 && (
                <div>
                  <p className="text-[11px] text-softWhite/60">Next steps for SOC</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[13px] text-softWhite/90">
                    {log.recommended_next_steps.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}

              <MentorAssistance logKey={logKey} variant="historyOnly" />
            </div>
          </section>

          <section className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[rgba(3,6,18,0.98)] p-3 text-xs text-softWhite shadow-soft-glass">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-space text-[11px] font-semibold uppercase tracking-[0.18em] text-softWhite/80">
                Raw log payload
              </h3>
            </div>
            <div className="h-full overflow-auto rounded-xl border border-white/10 bg-[rgba(2,6,23,0.98)] p-3 font-code text-[11px] leading-relaxed text-softWhite/90">
              {rawPayload}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
