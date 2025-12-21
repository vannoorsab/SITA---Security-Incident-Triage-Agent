from __future__ import annotations

import json
from typing import Any


def call_gemini(prompt: str) -> str:
    example_alert: dict[str, Any] = {
        "severity": "HIGH",
        "category": "authentication",
        "summary": "Suspicious failed login activity detected",
        "root_cause": "Multiple failed logins from a single IP address.",
        "remediation": [
            "Block the offending IP at the firewall or WAF.",
            "Enable multi-factor authentication for the affected accounts.",
        ],
    }

    return json.dumps({"alerts": [example_alert]})


def call_gemini_malformed_then_valid(prompt: str, _state: dict | None = None) -> str:
    if _state is None:
        _state = call_gemini_malformed_then_valid.__dict__.setdefault("state", {"calls": 0})

    _state["calls"] += 1
    if _state["calls"] == 1:
        return "SEVERITY: HIGH; this is not JSON!"

    return call_gemini(prompt)
