from __future__ import annotations

import json
from textwrap import dedent

from schemas import AnalyzerRequest, MentorRequest


ANALYZER_JSON_SCHEMA_DESCRIPTION = dedent(
    """
    Return a single JSON object with the following structure (and no extra fields):
    {
      "alerts": [
        {
          "severity": "one of: LOW, MEDIUM, HIGH, CRITICAL",
          "category": "short category string (e.g. authentication, network, access)",
          "summary": "1-2 sentence human-readable summary of the incident",
          "root_cause": "1-2 sentence explanation of the likely root cause",
          "impact_analysis": [
            "Outcome 1 (e.g. Data exfiltration)",
            "Outcome 2 (e.g. Service disruption)"
          ],
          "mitre_attack_id": "e.g. T1110",
          "mitre_attack_technique": "e.g. Brute Force",
          "confidence_score": 85,
          "remediation": [
            "short actionable remediation step 1",
            "short actionable remediation step 2"
          ]
        }
      ]
    }
    """
)

FEW_SHOT_EXAMPLES = dedent(
    """
    EXAMPLE 1
    =========
    INPUT EVENTS:
    - "2025-11-18 07:58:01 ERROR Failed login attempt from IP 1.2.3.4 for user alice"

    OUTPUT JSON:
    {"alerts": [{
      "severity": "HIGH",
      "category": "authentication",
      "summary": "Multiple failed login attempts detected from a single IP.",
      "root_cause": "Possible credential stuffing or brute-force attack from IP 1.2.3.4.",
      "impact_analysis": [
        "Unauthorized access to user account 'alice'",
        "Potential lateral movement if admin privileges gained"
      ],
      "mitre_attack_id": "T1110",
      "mitre_attack_technique": "Brute Force",
      "confidence_score": 90,
      "remediation": [
        "Temporarily block IP 1.2.3.4 at the firewall or WAF.",
        "Enforce multi-factor authentication for user alice."
      ]
    }]}

    EXAMPLE 2
    =========
    INPUT EVENTS:
    - "Firewall denied inbound connection from 5.6.7.8 to port 22 (SSH)"

    OUTPUT JSON:
    {"alerts": [{
      "severity": "MEDIUM",
      "category": "network",
      "summary": "Blocked inbound SSH connection from external IP.",
      "root_cause": "Untrusted external host attempted to establish SSH access.",
      "impact_analysis": [
        "Reconnaissance of open ports",
        "potential exploit attempt against SSH service"
      ],
      "mitre_attack_id": "T1046",
      "mitre_attack_technique": "Network Service Discovery",
      "confidence_score": 75,
      "remediation": [
        "Verify that SSH is not exposed to the public internet where unnecessary.",
        "Review firewall rules for least-privilege access."
      ]
    }]}
    """
)


def build_analyzer_prompt(req: AnalyzerRequest) -> str:
    events_lines = []
    for idx, event in enumerate(req.events, start=1):
        meta_json = json.dumps(event.metadata, sort_keys=True, default=str)
        events_lines.append(f"{idx}. RAW: {event.raw}\n   METADATA: {meta_json}")

    requested = req.requested_outputs or [
        "severity",
        "category",
        "summary",
        "root_cause",
        "remediation",
    ]

    prompt = f"""
    You are SITA Analyzer, a deterministic cybersecurity incident triage agent.

    - You analyze normalized security log events.
    - You MUST respond using ONLY a single JSON object.
    - DO NOT include any markdown, comments, explanations, or prose outside JSON.
    - Assume your sampling temperature is 0.1 (very low randomness).

    REQUIRED JSON OUTPUT SCHEMA:
    {ANALYZER_JSON_SCHEMA_DESCRIPTION}

    The client has specifically requested the following output fields:
    {", ".join(requested)}

    FEW-SHOT EXAMPLES (follow the same style and structure):
    {FEW_SHOT_EXAMPLES}

    Now analyze the following request and produce a single JSON object:

    TASK_ID: {req.task_id}
    EVENTS:
    {chr(10).join(events_lines)}

    Remember:
    - Output must be valid JSON.
    - Do not wrap JSON in backticks.
    - Do not add any additional top-level properties beyond what the schema allows.
    """

    return dedent(prompt).strip()


def build_json_fix_prompt(bad_output: str) -> str:
    prompt = f"""
    You are a JSON repair assistant for SITA Analyzer.

    The previous model response was supposed to be a JSON object following
    this schema:
    {ANALYZER_JSON_SCHEMA_DESCRIPTION}

    However, the response was not valid JSON. Your task is to fix it.

    PREVIOUS INVALID RESPONSE:
    <<START>>
    {bad_output}
    <<END>>

    Return ONLY valid JSON that best preserves the original intent of the
    response while strictly following the schema above. Do not include any
    extra commentary or markdown.
    """


    return dedent(prompt).strip()


from typing import Any, List, Dict

def build_attack_chain_prompt(events: List[Dict[str, Any]]) -> str:
    events_text = json.dumps(events, indent=2, default=str)
    return dedent(f"""
    You are SITA Attack Chain Agent.
    Correlate the following events into a coherent attack narrative.
    Identify the likely Kill Chain phase (Reconnaissance, Weaponization, Delivery, Exploitation, Installation, C2, Actions on Objectives).

    Events:
    {events_text}

    Output ONLY JSON:
    {{
      "narrative": "A cohesive story of the attack progression...",
      "kill_chain_phase": "Phase Name",
      "related_entities": ["IPs", "Users", "Files"],
      "confidence_score": 0.95
    }}
    """).strip()


def build_prediction_prompt(current_state: Dict[str, Any]) -> str:
    state_text = json.dumps(current_state, indent=2, default=str)
    return dedent(f"""
    You are SITA Prediction Agent.
    Based on the current incident state, predict the likely next steps and impact.

    Current State:
    {state_text}

    Output ONLY JSON:
    {{
      "likely_evolution": "What will probably happen next...",
      "time_to_impact": "e.g. 'Immediate', '2 hours'",
      "blast_radius": "impacted systems/users",
      "prevention_window": "Time remaining to stop it"
    }}
    """).strip()


def build_alerting_prompt(payload: Dict[str, Any]) -> str:
    data_text = json.dumps(payload, indent=2, default=str)
    return dedent(f"""
    You are SITA Alerting Agent.
    Summarize this incident for a high-priority notification.

    Data:
    {data_text}

    Output ONLY a short plain text summary suitable for SMS/Slack.
    """).strip()


def build_learning_prompt(incident_data: Dict[str, Any]) -> str:
    data_text = json.dumps(incident_data, indent=2, default=str)
    return dedent(f"""
    You are SITA Learning Agent.
    Analyze this resolved incident to propose new detection patterns-

    Incident:
    {data_text}

    Output ONLY JSON:
    {{
      "new_patterns": ["Pattern 1 description...", "Pattern 2 description..."],
      "confidence_improvement": "Low/Medium/High"
    }}
    """).strip()


def build_mentor_prompt(req: MentorRequest) -> str:
    context_text = json.dumps(req.context, indent=2, default=str)
    history_lines = []
    if req.history:
        for h in req.history:
            role = h.get("role", "unknown")
            content = h.get("content", "")
            history_lines.append(f"{role.upper()}: {content}")
    history_text = "\n".join(history_lines)

    return dedent(f"""
    You are SITA Mentor, an expert AI security analyst helping a human user understand an incident.

    Current Incident Context:
    {context_text}

    Conversation History:
    {history_text}

    User Query: {req.query}

    Instructions:
    - Provide a clear, concise, and helpful response.
    - Explain technical terms if necessary.
    - Verify your facts against the incident context.
    - Be empathetic but professional.

    Output ONLY JSON:
    {{
      "response": "Your response to the user...",
      "suggested_actions": ["Action 1", "Action 2"]
    }}
    """).strip()
