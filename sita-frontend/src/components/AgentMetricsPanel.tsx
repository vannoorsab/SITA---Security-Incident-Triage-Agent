import React from "react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid
} from "recharts";

export type AgentMetric = {
    timestamp: string;
    cpu: number;
    memory: number;
    latency: number;
};

type Props = {
    metrics: AgentMetric[];
    className?: string;
};

export default function AgentMetricsPanel({ metrics, className = "" }: Props) {
    const data = metrics.slice(-20);

    if (!metrics || metrics.length === 0) {
        return (
            <div className={`flex items-center justify-center h-full text-softWhite/40 text-xs italic ${className}`}>
                No metrics data available.
            </div>
        );
    }

    return (
        <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 h-full ${className}`}>
            <div className="flex flex-col rounded-xl border border-white/10 bg-white/5 p-3">
                <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-softWhite/70">
                    CPU Usage (%)
                </h4>
                <div className="flex-1 w-full min-h-[100px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data}>
                            <defs>
                                <linearGradient id="gradientCpu" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <Tooltip
                                contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", fontSize: "12px" }}
                                itemStyle={{ color: "#22d3ee" }}
                                formatter={(value: number) => [`${value.toFixed(1)}%`, "CPU"]}
                                labelFormatter={() => ""}
                            />
                            <Area
                                type="monotone"
                                dataKey="cpu"
                                stroke="#22d3ee"
                                fillOpacity={1}
                                fill="url(#gradientCpu)"
                                strokeWidth={2}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
                <div className="mt-2 text-right font-mono text-xs text-cyan-300">
                    {data[data.length - 1]?.cpu.toFixed(1)}%
                </div>
            </div>

            <div className="flex flex-col rounded-xl border border-white/10 bg-white/5 p-3">
                <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-softWhite/70">
                    Memory (MB)
                </h4>
                <div className="flex-1 w-full min-h-[100px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data}>
                            <defs>
                                <linearGradient id="gradientMem" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#c084fc" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#c084fc" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <Tooltip
                                contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", fontSize: "12px" }}
                                itemStyle={{ color: "#c084fc" }}
                                formatter={(value: number) => [`${value.toFixed(0)} MB`, "Mem"]}
                                labelFormatter={() => ""}
                            />
                            <Area
                                type="monotone"
                                dataKey="memory"
                                stroke="#c084fc"
                                fillOpacity={1}
                                fill="url(#gradientMem)"
                                strokeWidth={2}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
                <div className="mt-2 text-right font-mono text-xs text-purple-300">
                    {data[data.length - 1]?.memory.toFixed(0)} MB
                </div>
            </div>

            <div className="flex flex-col rounded-xl border border-white/10 bg-white/5 p-3">
                <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-softWhite/70">
                    Latency (ms)
                </h4>
                <div className="flex-1 w-full min-h-[100px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data}>
                            <defs>
                                <linearGradient id="gradientLat" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <Tooltip
                                contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", fontSize: "12px" }}
                                itemStyle={{ color: "#34d399" }}
                                formatter={(value: number) => [`${value.toFixed(0)} ms`, "Lat"]}
                                labelFormatter={() => ""}
                            />
                            <Area
                                type="monotone"
                                dataKey="latency"
                                stroke="#34d399"
                                fillOpacity={1}
                                fill="url(#gradientLat)"
                                strokeWidth={2}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
                <div className="mt-2 text-right font-mono text-xs text-emerald-300">
                    {data[data.length - 1]?.latency.toFixed(0)} ms
                </div>
            </div>
        </div>
    );
}
