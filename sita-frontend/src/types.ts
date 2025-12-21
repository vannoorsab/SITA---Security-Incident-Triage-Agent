export type AnalysisResult = {
  severity?: string;
  category?: string;
  summary?: string;
  root_cause?: string;
  impact_analysis?: string[];
  mitre_attack_id?: string;
  mitre_attack_technique?: string;
  confidence_score?: number;
  /** Immediate actions suggested by the analysis/LLM. */
  recommended_actions?: string[];
  /**
   * Step-by-step technical remediation instructions (typically produced by the
   * Gemini-based SITA agent). Mirrors the backend JSON schema.
   */
  remediation_steps?: string[];
  /** Hardening and recurrence-prevention steps. */
  prevention_steps?: string[];
  /**
   * SOC-focused follow-up tasks (tickets, notifications, investigations).
   * Named to align with the Gemini prompt.
   */
  recommended_next_steps?: string[];

  // Backend Fields
  status?: "NEW" | "INVESTIGATING" | "RESOLVED" | "ESCALATED";
  count?: number;
  sla_expires_at?: string;
  _id?: string;
  created_at?: string;

  [k: string]: any;
};
