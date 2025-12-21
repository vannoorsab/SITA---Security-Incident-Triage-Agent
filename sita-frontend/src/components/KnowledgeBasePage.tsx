import type { JSX } from "react";

export default function KnowledgeBasePage(): JSX.Element {
  return (
    <div className="flex h-full flex-col gap-4 text-sm text-softWhite/80">
      <div>
        <h2 className="font-space text-base font-semibold tracking-[0.18em] text-softWhite/90">KNOWLEDGE BASE</h2>
        <p className="mt-2 max-w-2xl text-xs text-softWhite/60">
          Curated explanations for common cloud security log patterns and their recommended remediations. Use this space like an
          always-on runbook for your SOC team.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="rounded-2xl border border-white/10 bg-[rgba(5,10,25,0.96)] p-4 shadow-soft-glass backdrop-blur-2xl">
          <h3 className="font-space text-xs font-semibold tracking-[0.18em] text-softWhite/85">AUTHENTICATION & IAM LOGS</h3>
          <p className="mt-2 text-[11px] text-softWhite/70">
            Failed sign-ins, permission-denied errors, and abnormal role changes.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>Detect repeated failed logins from the same IP or user.</li>
            <li>Spot sudden privilege escalations (viewer → owner, custom role grants).</li>
            <li>Track service accounts being used from unusual locations.</li>
          </ul>
          <p className="mt-3 text-[11px] font-semibold text-cyberAqua/90">Remediation examples</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>Force password reset and MFA enrollment for the impacted user.</li>
            <li>Revert risky IAM changes and review access with the owner.</li>
            <li>Create or tighten alerting for failed login storms.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[rgba(5,10,25,0.96)] p-4 shadow-soft-glass backdrop-blur-2xl">
          <h3 className="font-space text-xs font-semibold tracking-[0.18em] text-softWhite/85">NETWORK & FIREWALL LOGS</h3>
          <p className="mt-2 text-[11px] text-softWhite/70">
            Allowed/denied connections, port scans, and suspicious egress traffic.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>Identify repeated denied connections to sensitive ports (SSH, RDP, DB).</li>
            <li>Highlight spikes in outbound traffic to rare or foreign destinations.</li>
            <li>Correlate firewall denies with known malicious IP ranges.</li>
          </ul>
          <p className="mt-3 text-[11px] font-semibold text-cyberAqua/90">Remediation examples</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>Tighten security groups / firewall rules for exposed services.</li>
            <li>Block abusive IP ranges and add them to threat lists.</li>
            <li>Investigate workloads generating unusual egress and apply egress controls.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[rgba(5,10,25,0.96)] p-4 shadow-soft-glass backdrop-blur-2xl">
          <h3 className="font-space text-xs font-semibold tracking-[0.18em] text-softWhite/85">AUDIT & CONFIGURATION LOGS</h3>
          <p className="mt-2 text-[11px] text-softWhite/70">
            Resource creation/deletion, policy edits, and configuration drift.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>Track who created or deleted critical resources (buckets, VMs, keys).</li>
            <li>Detect policy changes that weaken security (public buckets, open firewalls).</li>
            <li>Watch for disabled logging, monitoring, or alerting on key projects.</li>
          </ul>
          <p className="mt-3 text-[11px] font-semibold text-cyberAqua/90">Remediation examples</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>Re-enable required audit logging and monitoring.</li>
            <li>Roll back risky policy edits to last known good configuration.</li>
            <li>Introduce approval workflows for high-risk configuration changes.</li>
          </ul>
        </section>
      </div>

      <div className="mt-2 rounded-2xl border border-dashed border-white/15 bg-[rgba(3,6,18,0.96)] p-4 text-[11px] text-softWhite/70">
        <p className="max-w-2xl">
          Future versions of SITA will ingest your own markdown runbooks and playbooks here, so every log pattern and remediation
          step can be customized to your cloud environment.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="rounded-2xl border border-white/10 bg-[rgba(5,10,25,0.96)] p-4 shadow-soft-glass backdrop-blur-2xl">
          <h3 className="font-space text-xs font-semibold tracking-[0.18em] text-softWhite/85">APPLICATION & RUNTIME LOGS</h3>
          <p className="mt-2 text-[11px] text-softWhite/70">
            Crashes, latency spikes, unexpected restarts, and abnormal API errors.
          </p>
          <p className="mt-3 text-[11px] font-semibold text-cyberAqua/90">What to look for</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>Sudden increases in 4xx/5xx API errors from the same service or endpoint.</li>
            <li>Repeated container restarts (CrashLoopBackOff, OOMKilled, health check failures).</li>
            <li>Latency patterns that spike only during certain hours or workloads.</li>
            <li>Requests coming from unusual clients or automated scanners.</li>
          </ul>
          <p className="mt-3 text-[11px] font-semibold text-cyberAqua/90">Remediation examples</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>Restart failing services and inspect last-known-good deployment versions.</li>
            <li>Add resource limits and autoscaling rules to prevent overload.</li>
            <li>Review dependency errors and update broken libraries or runtime images.</li>
            <li>Enable stronger API authentication controls to stop unwanted automated traffic.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[rgba(5,10,25,0.96)] p-4 shadow-soft-glass backdrop-blur-2xl">
          <h3 className="font-space text-xs font-semibold tracking-[0.18em] text-softWhite/85">STORAGE & DATA ACCESS LOGS</h3>
          <p className="mt-2 text-[11px] text-softWhite/70">
            Unauthorized reads/writes, unusual download spikes, and permission violations.
          </p>
          <p className="mt-3 text-[11px] font-semibold text-cyberAqua/90">What to look for</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>Large unexpected data exports from buckets or databases.</li>
            <li>Access from unfamiliar IPs or regions.</li>
            <li>Data reads from service accounts not normally used for that resource.</li>
            <li>Sudden configuration changes to storage policies or bucket permissions.</li>
          </ul>
          <p className="mt-3 text-[11px] font-semibold text-cyberAqua/90">Remediation examples</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>Revoke suspicious access tokens or service account keys.</li>
            <li>Enable object-level logging and versioning for sensitive data.</li>
            <li>Restrict public access and set least-privilege IAM on all buckets.</li>
            <li>Create alerts for abnormal data volumes or egress behavior.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[rgba(5,10,25,0.96)] p-4 shadow-soft-glass backdrop-blur-2xl">
          <h3 className="font-space text-xs font-semibold tracking-[0.18em] text-softWhite/85">SYSTEM & INFRASTRUCTURE LOGS</h3>
          <p className="mt-2 text-[11px] text-softWhite/70">
            Node failures, VM crashes, disk warnings, and network saturation.
          </p>
          <p className="mt-3 text-[11px] font-semibold text-cyberAqua/90">What to look for</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>CPU or memory saturation on a single node or VM.</li>
            <li>Disk almost-full alerts or high I/O wait times.</li>
            <li>Unexpected VM shutdowns or restarts.</li>
            <li>Network saturation caused by bursty workloads or unknown traffic patterns.</li>
          </ul>
          <p className="mt-3 text-[11px] font-semibold text-cyberAqua/90">Remediation examples</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-softWhite/80">
            <li>Increase machine type or add autoscaling capacity.</li>
            <li>Clean up unused files or resize persistent disks.</li>
            <li>Enable health checks, auto-repair, and restart policies.</li>
            <li>Investigate large traffic bursts and apply rate limits or firewall rules.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
