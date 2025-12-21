import { create } from "zustand";
import type { AgentId, AgentStatusState } from "../types/agent";

export type AgentEventLevel = "info" | "warn" | "error";

export interface AgentEvent {
  id: string;
  agentId: AgentId;
  ts: string;
  message: string;
  level: AgentEventLevel;
}

export interface AgentMetricsSnapshot {
  cpu: number[]; // recent samples
  memory: number[];
  latencyMs: number[];
  tasksPerMin: number[];
  successRate: number[]; // percentage samples
}

export interface AgentRealtimeState {
  id: AgentId;
  name: string;
  status: AgentStatusState;
  mode: "normal" | "debug" | "verbose";
  heartbeatAt: string;
  latestAction?: string;
  currentTask?: string;
  etaSeconds?: number | null;
  events: AgentEvent[];
  metrics: AgentMetricsSnapshot;
}

interface AgentStoreState {
  agents: Record<AgentId, AgentRealtimeState>;
  selectedAgentId: AgentId | null;
  setSelectedAgent(id: AgentId | null): void;
  upsertAgent(partial: Partial<AgentRealtimeState> & { id: AgentId }): void;
  appendEvent(event: AgentEvent): void;
  setMode(agentId: AgentId, mode: AgentRealtimeState["mode"]): void;
}

const DEFAULT_METRICS: AgentMetricsSnapshot = {
  cpu: [],
  memory: [],
  latencyMs: [],
  tasksPerMin: [],
  successRate: [],
};

const DISPLAY_NAMES: Record<AgentId, string> = {
  collector: "Collector",
  analyzer: "Analyzer",
  triage: "Triage",
  remediation: "Remediation",
  orchestrator: "Orchestrator",
  reporter: "Reporter",
  learning: "Learning",
};

export const useAgentRealtimeStore = create<AgentStoreState>((set) => ({
  agents: (Object.keys(DISPLAY_NAMES) as AgentId[]).reduce((acc, id) => {
    acc[id] = {
      id,
      name: DISPLAY_NAMES[id],
      status: "idle",
      mode: "normal",
      heartbeatAt: new Date().toISOString(),
      events: [],
      metrics: DEFAULT_METRICS,
    };
    return acc;
  }, {} as Record<AgentId, AgentRealtimeState>),
  selectedAgentId: null,
  setSelectedAgent: (selectedAgentId: AgentId | null) => set({ selectedAgentId }),
  upsertAgent: (partial: Partial<AgentRealtimeState> & { id: AgentId }) => {
    set((state: AgentStoreState) => {
      const existing = state.agents[partial.id];
      const nowIso = new Date().toISOString();
      const merged: AgentRealtimeState = {
        ...existing,
        ...partial,
        heartbeatAt: partial.heartbeatAt || nowIso,
        metrics: partial.metrics || existing.metrics || DEFAULT_METRICS,
        events: existing.events || [],
      };
      return {
        agents: {
          ...state.agents,
          [partial.id]: merged,
        },
      };
    });
  },
  appendEvent: (event: AgentEvent) => {
    set((state: AgentStoreState) => {
      const agent = state.agents[event.agentId];
      if (!agent) return state;
      const events = [...agent.events, event].slice(-200);
      const latestAction = event.message;
      return {
        agents: {
          ...state.agents,
          [event.agentId]: {
            ...agent,
            events,
            latestAction,
            heartbeatAt: event.ts,
          },
        },
      };
    });
  },
  setMode: (agentId: AgentId, mode: AgentRealtimeState["mode"]) => {
    set((state: AgentStoreState) => {
      const agent = state.agents[agentId];
      if (!agent) return state;
      return {
        agents: {
          ...state.agents,
          [agentId]: { ...agent, mode },
        },
      };
    });
  },
}));
