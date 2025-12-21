from __future__ import annotations

from typing import Any, Dict, List

from pydantic import BaseModel, Field


class AnalyzerEvent(BaseModel):
    raw: str
    metadata: Dict[str, Any] = Field(default_factory=dict)


class AnalyzerRequest(BaseModel):
    task_id: str
    events: List[AnalyzerEvent]
    requested_outputs: List[str] = Field(default_factory=list)


class IPEnrichment(BaseModel):
    ip: str
    abuse_score: int
    is_malicious: bool
    reason: str


class DomainEnrichment(BaseModel):
    domain: str
    registrar: str
    country: str
    is_suspicious: bool


class Enrichment(BaseModel):
    ips: List[IPEnrichment] = Field(default_factory=list)
    domains: List[DomainEnrichment] = Field(default_factory=list)


class AnalyzerAlert(BaseModel):
    severity: str
    category: str
    summary: str
    root_cause: str
    impact_analysis: List[str]
    mitre_attack_id: str
    mitre_attack_technique: str
    confidence_score: int
    remediation: List[str]
    enrichment: Enrichment = Field(default_factory=Enrichment)


class AttackChainRequest(BaseModel):
    task_id: str
    events: List[AnalyzerEvent]


class AttackChainResult(BaseModel):
    narrative: str
    kill_chain_phase: str
    related_entities: List[str]
    confidence_score: float


class PredictionRequest(BaseModel):
    task_id: str
    current_state: Dict[str, Any]


class PredictionResult(BaseModel):
    likely_evolution: str
    time_to_impact: str
    blast_radius: str
    prevention_window: str


class AlertingRequest(BaseModel):
    task_id: str
    alert_payload: Dict[str, Any]
    channels: List[str] = Field(default=["email"])


class AlertingResult(BaseModel):
    status: str
    delivered_to: List[str]


class MentorRequest(BaseModel):
    query: str
    context: Dict[str, Any]
    history: List[Dict[str, str]] = []

class MentorResult(BaseModel):
    response: str
    suggested_actions: List[str] = []


class LearningRequest(BaseModel):
    task_id: str
    incident_data: Dict[str, Any]


class LearningResult(BaseModel):
    new_patterns: List[str]
    confidence_improvement: str
