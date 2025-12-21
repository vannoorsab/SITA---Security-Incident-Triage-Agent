import type { JSX } from "react";

interface HomePageProps {
  cloudConnected: boolean;
  onConnect: () => void;
  onOpenDashboard: () => void;
}

export default function HomePage({ cloudConnected, onConnect, onOpenDashboard }: HomePageProps): JSX.Element {
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-nebula-gradient text-left">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -inset-40 opacity-60 mix-blend-screen blur-3xl animate-nebula-drift" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0,rgba(122,79,255,0.35)_0,transparent_55%),radial-gradient(circle_at_80%_100%,rgba(255,90,241,0.25)_0,transparent_55%)] opacity-50 mix-blend-screen animate-fog-drift" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_1px_at_10%_20%,rgba(233,237,255,0.8)_0,transparent_40%),radial-gradient(circle_1px_at_40%_70%,rgba(233,237,255,0.8)_0,transparent_40%),radial-gradient(circle_1px_at_70%_30%,rgba(233,237,255,0.9)_0,transparent_40%),radial-gradient(circle_1px_at_90%_60%,rgba(233,237,255,0.7)_0,transparent_40%)] opacity-70 animate-twinkle" />
      </div>

      <div className="relative flex h-full flex-col overflow-y-auto px-6 py-8 md:px-10 md:py-10 lg:px-14 lg:py-12 space-y-16">
        <section className="flex flex-col gap-10 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-[rgba(233,237,255,0.06)] px-4 py-1 text-[11px] font-medium tracking-[0.28em] text-cyberAqua backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-cyberAqua shadow-[0_0_12px_rgba(45,226,230,0.9)]" />
              CLOUD SECURITY INTELLIGENCE
            </div>
            <h1 className="font-space text-3xl md:text-4xl lg:text-[2.6rem] font-semibold tracking-[0.12em] text-softWhite drop-shadow-[0_0_22px_rgba(10,23,46,1)]">
              Welcome to SITA
            </h1>
            <p className="font-body text-sm md:text-base text-softWhite/80 max-w-xl">
              SITA is an AI Security Incident Triage Agent for your cloud. It observes your universe of logs, understands
              what each event means, and turns noisy telemetry into clear, prioritized security insights for your team.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-softWhite/80">
              <span className="inline-flex items-center gap-2 rounded-full bg-[rgba(5,10,25,0.9)] px-3 py-1 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Reduces alert fatigue with AI-driven triage.
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-[rgba(5,10,25,0.9)] px-3 py-1 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                Translates complex logs into human-readable narratives.
              </span>
            </div>

            <div className="mt-6 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={cloudConnected ? onOpenDashboard : onConnect}
                className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-[conic-gradient(from_150deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] px-7 py-2.5 text-sm font-semibold text-softWhite shadow-cosmic transition-transform duration-200 hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-cyberAqua/80"
              >
                <span className="absolute inset-[1px] rounded-full bg-[rgba(5,10,25,0.98)]" />
                <span className="relative flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyberAqua/80" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyberAqua" />
                  </span>
                  <span>{cloudConnected ? "Open Dashboard →" : "Connect to Cloud →"}</span>
                </span>
              </button>
            </div>
          </div>

          <div className="relative mx-auto mt-6 flex h-[260px] w-[260px] items-center justify-center md:mt-0 md:h-[320px] md:w-[320px]">
            <div className="absolute inset-10 rounded-full border border-[rgba(233,237,255,0.16)] bg-[radial-gradient(circle_at_30%_0,rgba(45,226,230,0.4)_0,transparent_55%),radial-gradient(circle_at_70%_100%,rgba(255,90,241,0.4)_0,transparent_55%),radial-gradient(circle_at_50%_50%,rgba(122,79,255,0.3)_0,transparent_55%)] shadow-[0_0_70px_rgba(0,0,0,1)] backdrop-blur-3xl" />
            <div className="absolute inset-0 rounded-full border border-cyberAqua/40 animate-glow-pulse" />
            <div className="relative z-10 flex h-28 w-28 items-center justify-center rounded-full bg-[rgba(5,10,25,0.96)] shadow-[0_0_60px_rgba(45,226,230,0.75)]">
              <div className="flex flex-col items-center text-center">
                <span className="text-[11px] uppercase tracking-[0.18em] text-softWhite/60">Core</span>
                <span className="mt-1 font-space text-base font-semibold text-cyberAqua drop-shadow-[0_0_18px_rgba(45,226,230,0.9)]">
                  SITA
                </span>
                <span className="mt-1 text-[10px] text-softWhite/50">Triage Engine</span>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-3xl space-y-3 rounded-2xl border border-[rgba(233,237,255,0.12)] bg-[rgba(5,10,25,0.96)] p-5 shadow-soft-glass backdrop-blur-2xl">
          <h2 className="font-space text-lg font-semibold tracking-[0.18em] text-softWhite/90">
            WHAT IS SITA?
          </h2>
          <p className="font-body text-sm text-softWhite/80">
            SITA is an <strong className="font-semibold">AI Security Incident Triage Agent</strong> for your cloud
            environment. It continuously ingests logs from services like Cloud Logging, GCE, and Cloud Run, then turns
            low-level telemetry into high-level, security-focused stories.
          </p>
          <p className="font-body text-sm text-softWhite/80">
            Instead of chasing individual log lines, your team sees normalized events, clear severity labels, and concise
            explanations of what is happening and why. SITA reduces noise so engineers can focus on decision-making rather
            than parsing.
          </p>
          <p className="font-body text-sm text-softWhite/80">
            Whether you are investigating an incident, validating detections, or simply trying to understand unusual
            activity, SITA becomes a calm, opinionated guide through your cloud log universe.
          </p>
        </section>

        <section className="space-y-5">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-space text-lg font-semibold tracking-[0.18em] text-softWhite/90">
                WHAT SITA AGENTS DO
              </h2>
              <p className="font-body text-xs text-softWhite/70 max-w-xl">
                A constellation of specialized agents collaborates to take an event from raw log line to clear, actionable
                triage output.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <PipelineStep title="Log Collection" description="Pulls logs from Cloud Logging, GCE, Cloud Run, and other sources." />
            <PipelineStep title="Event Normalization" description="Standardizes fields and shapes data into a consistent schema." />
            <PipelineStep title="AI Analysis" description="Uses AI to detect patterns, anomalies, and potential threats." />
            <PipelineStep title="Severity Classification" description="Assigns severity levels based on impact and confidence." />
            <PipelineStep title="Triage" description="Prioritizes events so analysts see the most critical issues first." />
            <PipelineStep title="Remediation Assistance" description="Suggests safe, guided remediation steps and playbooks." />
            <PipelineStep title="Learning & Knowledge Building" description="Learns from past incidents and feedback to improve over time." />
            <PipelineStep title="Reporting" description="Generates human-readable summaries, timelines, and SOC-ready reports." />
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-[rgba(233,237,255,0.14)] bg-[rgba(5,10,25,0.96)] p-5 shadow-soft-glass backdrop-blur-2xl">
          <h2 className="font-space text-lg font-semibold tracking-[0.18em] text-softWhite/90">
            HOW IT WORKS
          </h2>
          <p className="font-body text-xs text-softWhite/70 max-w-2xl">
            Cloud Logs → Pub/Sub → SITA Agents → Dashboard Insights. SITA sits between your telemetry and your team,
            turning raw data into a navigable galaxy of incidents, alerts, and explanations.
          </p>

          <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)] items-center">
            <div className="space-y-2 font-body text-xs text-softWhite/75">
              <p>
                <strong className="text-softWhite">Cloud</strong> — GCP services emit structured and unstructured logs for
                every operation.
              </p>
              <p>
                <strong className="text-softWhite">Pub/Sub</strong> — A reliable event stream transports these logs into the
                SITA universe.
              </p>
              <p>
                <strong className="text-softWhite">SITA Agents</strong> — A constellation of specialized agents collaborate
                to normalize, analyze, triage, and learn from every event.
              </p>
              <p>
                <strong className="text-softWhite">Dashboard</strong> — Analysts view a calm, prioritized map of what
                matters now, with drill-downs and AI explanations.
              </p>
            </div>

            <div className="relative h-52 rounded-2xl border border-[rgba(233,237,255,0.18)] bg-[radial-gradient(circle_at_0%_0%,rgba(45,226,230,0.22)_0,transparent_55%),radial-gradient(circle_at_120%_120%,rgba(255,90,241,0.24)_0,transparent_55%),linear-gradient(to_bottom,#050816,#050a17)] shadow-soft-glass">
              <div className="absolute left-4 top-1/2 flex -translate-y-1/2 flex-col items-start gap-1">
                <div className="rounded-xl bg-[rgba(5,10,25,0.95)] px-3 py-2 text-xs shadow-[0_0_18px_rgba(10,23,46,0.9)]">
                  <div className="font-space text-[11px] tracking-[0.14em] text-softWhite/70">CLOUD</div>
                  <div className="mt-1 font-body text-[11px] text-softWhite/85">GCP Logs</div>
                </div>
              </div>

              <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2">
                <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(5,10,25,0.95)] shadow-[0_0_26px_rgba(45,226,230,0.7)]">
                  <span className="h-3 w-3 rounded-full bg-cyberAqua" />
                </div>
                <div className="font-space text-[11px] tracking-[0.16em] text-softWhite/70">PUB/SUB</div>
              </div>

              <div className="absolute right-24 top-1/2 flex -translate-y-1/2 flex-col items-center gap-2">
                <div className="relative h-20 w-20 rounded-full bg-[rgba(5,10,25,0.95)] shadow-[0_0_40px_rgba(122,79,255,0.7)]">
                  <span className="absolute left-1 top-2 h-4 w-4 rounded-full bg-[rgba(45,226,230,0.35)]" />
                  <span className="absolute right-1 top-3 h-3.5 w-3.5 rounded-full bg-[rgba(255,90,241,0.35)]" />
                  <span className="absolute bottom-2 left-4 h-3.5 w-3.5 rounded-full bg-[rgba(122,79,255,0.45)]" />
                  <span className="absolute bottom-2 right-2 h-3 w-3 rounded-full bg-[rgba(233,237,255,0.2)]" />
                </div>
                <div className="font-space text-[11px] tracking-[0.16em] text-softWhite/70">SITA AGENTS</div>
              </div>

              <div className="absolute right-4 top-1/2 flex -translate-y-1/2 flex-col items-start gap-1">
                <div className="w-28 rounded-xl bg-[rgba(5,10,25,0.95)] px-3 py-2 text-xs shadow-[0_0_22px_rgba(10,23,46,0.9)]">
                  <div className="font-space text-[11px] tracking-[0.14em] text-softWhite/70">DASHBOARD</div>
                  <div className="mt-1 h-2 w-20 rounded-full bg-[rgba(45,226,230,0.5)]" />
                  <div className="mt-1 h-2 w-16 rounded-full bg-[rgba(122,79,255,0.5)]" />
                  <div className="mt-1 h-[1px] w-full bg-[rgba(233,237,255,0.2)]" />
                  <div className="mt-1 h-2 w-full rounded bg-[rgba(233,237,255,0.12)]" />
                </div>
              </div>

            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-space text-lg font-semibold tracking-[0.18em] text-softWhite/90">
            WHAT YOU CAN DO WITH SITA
          </h2>
          <ul className="grid gap-2 font-body text-sm text-softWhite/80 md:grid-cols-2">
            <li>Detect anomalies and suspicious behavior across cloud workloads.</li>
            <li>Investigate events with AI-generated context, summaries, and root cause hints.</li>
            <li>Understand complex logs using natural language explanations.</li>
            <li>Prioritize threats based on severity and likely impact.</li>
            <li>Remediate faster with guided actions and playbook suggestions.</li>
          </ul>
        </section>

        <section className="space-y-4 rounded-2xl border border-[rgba(233,237,255,0.14)] bg-[rgba(5,10,25,0.96)] p-5 shadow-soft-glass backdrop-blur-2xl">
          <h2 className="font-space text-lg font-semibold tracking-[0.18em] text-softWhite/90">
            HOW TO USE SITA
          </h2>
          <ol className="list-decimal space-y-1 pl-4 font-body text-sm text-softWhite/80">
            <li>Connect your cloud project using the “Connect to Cloud” button.</li>
            <li>Open the Dashboard to see agent activity and high-level insights.</li>
            <li>Explore logs and events using filters, history views, and agents.</li>
            <li>Use Instant Log Triage to paste raw logs and get AI analysis on demand.</li>
            <li>Review insights, follow suggested actions, and respond to alerts.</li>
          </ol>
          <div className="mt-4">
            <button
              type="button"
              onClick={cloudConnected ? onOpenDashboard : onConnect}
              className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-[conic-gradient(from_150deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] px-7 py-2.5 text-sm font-semibold text-softWhite shadow-cosmic transition-transform duration-200 hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-cyberAqua/80"
            >
              <span className="absolute inset-[1px] rounded-full bg-[rgba(5,10,25,0.98)]" />
              <span className="relative flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyberAqua/80" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyberAqua" />
                </span>
                <span>Connect to Cloud →</span>
              </span>
            </button>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-[rgba(233,237,255,0.14)] bg-[rgba(5,10,25,0.96)] p-5 shadow-soft-glass backdrop-blur-2xl">
          <h2 className="font-space text-lg font-semibold tracking-[0.18em] text-softWhite/90">
            WATCH SITA IN ACTION
          </h2>
          <p className="font-body text-xs text-softWhite/70 max-w-2xl">
            A short walkthrough of how the SITA agent watches your cloud galaxy, triages incidents, and turns noisy logs into
            clear security stories.
          </p>
          <div className="mt-2 overflow-hidden rounded-2xl border border-[rgba(233,237,255,0.2)] bg-[rgba(5,10,25,0.98)] shadow-soft-glass">
            <div className="aspect-video w-full">
              <iframe
                className="h-full w-full rounded-2xl"
                src="https://www.youtube.com/embed/hR42d7y3Ws4"
                title="SITA Demo"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>

          <div className="mt-4 text-center">
            <div className="font-space text-[0.75rem] uppercase tracking-[0.5em] text-softWhite/50">
              Built by
            </div>
            <div className="mt-2 bg-[conic-gradient(from_160deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] bg-clip-text font-space text-2xl md:text-3xl font-semibold uppercase tracking-[0.45em] text-transparent drop-shadow-[0_0_22px_rgba(10,23,46,1)]">
              VANNOOR
            </div>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-[11px] text-softWhite/60">
          <span>© {new Date().getFullYear()} SITA. All rights reserved.</span>
          <div className="flex flex-wrap gap-4">
            <button type="button" className="hover:text-cyberAqua/90">
              Docs
            </button>
            <button type="button" className="hover:text-cyberAqua/90">
              GitHub
            </button>
            <button type="button" className="hover:text-cyberAqua/90">
              Contact
            </button>
            <button type="button" className="hover:text-cyberAqua/90">
              Privacy
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

interface PipelineStepProps {
  title: string;
  description: string;
}

function PipelineStep({ title, description }: PipelineStepProps): JSX.Element {
  return (
    <div className="group flex flex-col gap-2 rounded-2xl border border-[rgba(233,237,255,0.15)] bg-[rgba(5,10,25,0.96)] p-3 text-xs text-softWhite shadow-soft-glass backdrop-blur-2xl transition-transform duration-200 hover:-translate-y-1 hover:border-cyberAqua/70 hover:shadow-[0_0_26px_rgba(45,226,230,0.55)]">
      <div className="flex items-center gap-2">
        <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_0,rgba(45,226,230,0.6)_0,transparent_55%),radial-gradient(circle_at_70%_100%,rgba(122,79,255,0.6)_0,transparent_55%)] shadow-[0_0_22px_rgba(10,23,46,1)]">
          <span className="h-2.5 w-2.5 rounded-full bg-softWhite/90" />
        </span>
        <h3 className="font-space text-[12px] font-semibold tracking-[0.14em] text-softWhite/90">{title}</h3>
      </div>
      <p className="font-body text-[11px] leading-relaxed text-softWhite/80">{description}</p>
    </div>
  );
}
