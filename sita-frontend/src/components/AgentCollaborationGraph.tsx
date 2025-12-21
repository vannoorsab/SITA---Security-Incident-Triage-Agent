import React from "react";
import type { AgentStatus } from "../types/agent";

type Props = {
    agents: AgentStatus[];
    activeAgentId?: string | null;
    className?: string;
};

const PIPELINE = [
    { id: "collector", label: "Collector" },
    { id: "analyzer", label: "Analyzer" },
    { id: "triage", label: "Triage" },
    { id: "remediation", label: "Remediation" },
    { id: "orchestrator", label: "Orchestrator" },
    { id: "reporter", label: "Reporter" },
    { id: "learning", label: "Learning" }
];

export default function AgentCollaborationGraph({ agents, activeAgentId, className = "" }: Props) {
    const getStatusColor = (id: string) => {
        const agent = agents.find(a => a.id === id);
        if (!agent) return "border-white/10 text-white/30";
        if (agent.status === "running" || id === activeAgentId) return "border-emerald-500 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.4)]";
        if (agent.status === "error") return "border-rose-500 text-rose-400";
        return "border-white/20 text-softWhite/60";
    };

    return (
        <div className={`flex flex-col items-center justify-center p-4 relative ${className}`}>
            <div className="text-xs text-softWhite/40 uppercase mb-4 tracking-widest">
                Live Collaboration Graph
            </div>

            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20">
                <defs>
                    <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                        <polygon points="0 0, 10 3.5, 0 7" fill="#ffffff" />
                    </marker>
                </defs>
            </svg>

            <div className="grid grid-cols-7 gap-4 w-full">
                {PIPELINE.map((node, index) => {
                    const isActive = node.id === activeAgentId;
                    const statusClass = getStatusColor(node.id);

                    return (
                        <div key={node.id} className="flex flex-col items-center relative group">
                            <div
                                className={`w-14 h-14 rounded-full border-2 bg-black/40 backdrop-blur-md flex items-center justify-center transition-all duration-300 z-10 ${statusClass} ${isActive ? 'scale-110 ring-2 ring-emerald-500/20' : ''}`}
                            >
                                <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-400 animate-pulse' : 'bg-white/10'}`} />
                            </div>

                            <div className={`mt-2 text-[10px] font-mono tracking-tight transition-colors ${isActive ? 'text-emerald-300' : 'text-softWhite/50'}`}>
                                {node.label}
                            </div>

                            {index < PIPELINE.length - 1 && (
                                <div className="absolute top-7 left-1/2 w-[calc(100%+16px)] h-[2px] bg-white/5 -z-0">
                                    {isActive && (
                                        <div className="h-full bg-gradient-to-r from-emerald-500 to-transparent w-full animate-flow" />
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className="mt-6 flex gap-4 text-[10px] text-softWhite/30">
                <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-emerald-500/50" /> Active
                </div>
                <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-white/20 border border-white/10" /> Idle
                </div>
            </div>
        </div>
    );
}
