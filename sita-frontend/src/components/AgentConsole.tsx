import React, { useState, useEffect } from "react";
import { useAgentRealtimeStore } from "../state/useAgentRealtimeStore";
import { fetchAgentsActivity, executeAgentCommand } from "../api";
import AgentCollaborationGraph from "./AgentCollaborationGraph";
import AgentActivityStream, { type ActivityLog } from "./AgentActivityStream";
import AgentMetricsPanel from "./AgentMetricsPanel";
import type { AgentStatus } from "../types/agent";
import { socket } from "../socket";

const MOCK_LOGS: ActivityLog[] = [
    { id: "1", agentId: "collector", timestamp: new Date().toISOString(), message: "Ingesting stream from Cloud Logging...", type: "info" },
    { id: "2", agentId: "analyzer", timestamp: new Date().toISOString(), message: "Detected anomalous IP request pattern.", type: "warning" },
    { id: "3", agentId: "analyzer", timestamp: new Date().toISOString(), message: "Evaluating severity based on MITRE ATT&CK similarity...", type: "reasoning" },
];

export default function AgentConsole() {
    const { agents, upsertAgent } = useAgentRealtimeStore();
    const [selectedAgentId, setSelectedAgentId] = useState<string | null>("analyzer");
    const [commandInput, setCommandInput] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(MOCK_LOGS);

    useEffect(() => {
        fetchAgentsActivity();

        socket.on("agent-status", (data: any) => {
            if (data && data.id) {
                upsertAgent(data);
            }
        });

        socket.on("agent-metrics", (data: Record<string, any>) => {
            Object.entries(data).forEach(([id, metrics]) => {
                const agent = useAgentRealtimeStore.getState().agents[id as any];
                if (!agent) return;

                const currentMetrics = agent.metrics || { cpu: [], memory: [], latency: [], tasksPerMin: [], successRate: [] };
                const nextMetrics = {
                    ...currentMetrics,
                    cpu: [...currentMetrics.cpu, metrics.cpu].slice(-20),
                    memory: [...currentMetrics.memory, metrics.memory].slice(-20),
                    latencyMs: [...currentMetrics.latencyMs, metrics.latency].slice(-20)
                };

                upsertAgent({ id: id as any, metrics: nextMetrics });
            });
        });

        socket.on("agent-event", (event: ActivityLog) => {
            setActivityLogs(prev => [...prev, event]);
        });

        return () => {
            socket.off("agent-status");
            socket.off("agent-metrics");
            socket.off("agent-event");
        };
    }, [upsertAgent]);

    const handleSendCommand = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!commandInput.trim() || !selectedAgentId) return;

        setIsProcessing(true);
        const cmdLog: ActivityLog = {
            id: Date.now().toString(),
            agentId: "user",
            timestamp: new Date().toISOString(),
            message: `Command sent to ${selectedAgentId}: "${commandInput}"`,
            type: "info"
        };
        setActivityLogs(prev => [...prev, cmdLog]);

        try {
            const res = await executeAgentCommand(selectedAgentId, commandInput);

            const respLog: ActivityLog = {
                id: (Date.now() + 1).toString(),
                agentId: selectedAgentId,
                timestamp: new Date().toISOString(),
                message: res.data?.message || "Command executed.",
                type: "success",
                metadata: res.data?.data
            };
            setActivityLogs(prev => [...prev, respLog]);
            setCommandInput("");
        } catch (err: any) {
            const errLog: ActivityLog = {
                id: (Date.now() + 1).toString(),
                agentId: selectedAgentId,
                timestamp: new Date().toISOString(),
                message: `Command failed: ${err.message}`,
                type: "error"
            };
            setActivityLogs(prev => [...prev, errLog]);
        } finally {
            setIsProcessing(false);
        }
    };

    const selectedAgent = selectedAgentId ? agents[selectedAgentId] : null;

    const agentList: AgentStatus[] = Object.values(agents).map(a => ({
        id: a.id,
        label: a.name,
        status: a.status,
        lastUpdated: a.heartbeatAt
    }));

    const metricData = selectedAgent?.metrics
        ? selectedAgent.metrics.cpu.map((_, i) => ({
            timestamp: new Date().toISOString(),
            cpu: selectedAgent.metrics.cpu[i],
            memory: selectedAgent.metrics.memory[i],
            latency: selectedAgent.metrics.latencyMs[i]
        }))
        : [];

    return (
        <div className="flex h-full flex-col gap-6 p-6 animate-fadeIn">
            <div className="flex flex-col gap-2">
                <h1 className="font-space text-2xl font-bold tracking-tight text-white">
                    Agent Command Console
                </h1>
                <p className="max-w-3xl text-sm text-softWhite/60">
                    Monitor real-time agent coordination, inspect reasoning chains, and inject commands into the pipeline.
                </p>
            </div>

            <div className="w-full rounded-2xl border border-white/10 bg-white/5 p-1 backdrop-blur-sm">
                <AgentCollaborationGraph
                    agents={agentList}
                    activeAgentId={selectedAgentId}
                    className="h-32"
                />
            </div>

            <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-4 min-h-[500px]">

                <div className="flex flex-col gap-3 lg:col-span-1 rounded-2xl border border-white/10 bg-black/20 p-4">
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-softWhite/50">
                        Agents Status
                    </h3>
                    <div className="flex flex-col gap-2 overflow-y-auto pr-2">
                        {agentList.map((agent) => {
                            const isActive = agent.id === selectedAgentId;
                            return (
                                <button
                                    key={agent.id}
                                    onClick={() => setSelectedAgentId(agent.id)}
                                    className={`group relative flex items-center justify-between rounded-xl border p-3 transition-all
                    ${isActive
                                            ? "border-emerald-500/50 bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.1)]"
                                            : "border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/10"}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`h-2 w-2 rounded-full shadow-[0_0_8px_currentColor] 
                      ${agent.status === 'running' ? 'bg-emerald-400 text-emerald-400' :
                                                agent.status === 'error' ? 'bg-rose-500 text-rose-500' : 'bg-slate-500 text-slate-500'}`}
                                        />
                                        <div className="text-left">
                                            <div className={`font-space text-xs font-medium tracking-wide ${isActive ? 'text-white' : 'text-softWhite/80'}`}>
                                                {agent.label}
                                            </div>
                                            <div className="text-[10px] text-softWhite/40">
                                                {agent.status.toUpperCase()}
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="flex flex-col gap-4 lg:col-span-2">
                    <div className="h-40 w-full">
                        <AgentMetricsPanel metrics={metricData} />
                    </div>

                    <div className="flex-1 min-h-[300px]">
                        <AgentActivityStream logs={activityLogs.filter(l => !selectedAgentId || l.agentId === selectedAgentId || l.agentId === 'user')} className="h-full" />
                    </div>

                    <form onSubmit={handleSendCommand} className="relative mt-auto">
                        <div className="relative flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 p-1 pl-4 focus-within:border-emerald-500/50 focus-within:ring-1 focus-within:ring-emerald-500/50 transition-all">
                            <span className="text-emerald-500 font-mono">{">"}</span>
                            <input
                                type="text"
                                value={commandInput}
                                onChange={(e) => setCommandInput(e.target.value)}
                                placeholder={`Send command to ${selectedAgent ? selectedAgent.name : "agent"}...`}
                                className="flex-1 bg-transparent py-2 text-sm text-white placeholder-white/20 focus:outline-none font-mono"
                                disabled={!selectedAgentId || isProcessing}
                            />
                            <button
                                type="submit"
                                disabled={!commandInput || isProcessing}
                                className="rounded-lg bg-emerald-600/20 px-4 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-600/30 disabled:opacity-50 transition-colors uppercase tracking-wider"
                            >
                                {isProcessing ? "Sending..." : "Execute"}
                            </button>
                        </div>
                        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                            {['Analyze status', 'Explain reasoning', 'Reset state', 'Show logs'].map(suggestion => (
                                <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() => setCommandInput(suggestion)}
                                    className="whitespace-nowrap rounded-md border border-white/5 bg-white/5 px-2 py-1 text-[10px] text-softWhite/50 hover:bg-white/10 hover:text-softWhite transition"
                                >
                                    {suggestion}
                                </button>
                            ))}
                        </div>
                    </form>
                </div>

                <div className="lg:col-span-1 flex flex-col gap-4">
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 h-full">
                        <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-softWhite/50 border-b border-white/5 pb-2">
                            Agent Intelligence
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="text-[10px] text-softWhite/40 uppercase">Mode</label>
                                <div className="font-mono text-sm text-emerald-400">
                                    {selectedAgent?.mode.toUpperCase() || "UNKNOWN"}
                                </div>
                            </div>

                            <div>
                                <label className="text-[10px] text-softWhite/40 uppercase">Last Heartbeat</label>
                                <div className="font-mono text-xs text-softWhite/80">
                                    {selectedAgent?.heartbeatAt
                                        ? new Date(selectedAgent.heartbeatAt).toLocaleTimeString()
                                        : "—"}
                                </div>
                            </div>

                            <div>
                                <label className="text-[10px] text-softWhite/40 uppercase">Current Task</label>
                                <p className="text-xs text-softWhite/70 mt-1 leading-relaxed">
                                    {selectedAgent?.currentTask || "Idle. Waiting for events."}
                                </p>
                            </div>

                            <div className="pt-4 border-t border-white/5">
                                <label className="text-[10px] text-softWhite/40 uppercase mb-2 block">Action Controls</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button className="rounded border border-amber-500/30 bg-amber-500/10 py-1.5 text-[10px] font-medium text-amber-300 hover:bg-amber-500/20">
                                        PAUSE AGENT
                                    </button>
                                    <button className="rounded border border-rose-500/30 bg-rose-500/10 py-1.5 text-[10px] font-medium text-rose-300 hover:bg-rose-500/20">
                                        RESTART
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
