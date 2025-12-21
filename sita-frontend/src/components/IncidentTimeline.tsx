import { useMemo } from 'react';
import type { AgentTraceEntry } from './AlertsTable';

type TimelineEvent = {
    ts: Date;
    label: string;
    source: 'alert' | 'agent' | 'user';
    details?: string;
    status?: string;
};

type IncidentTimelineProps = {
    alert?: any;
    incidents?: any[];
    className?: string;
};

export default function IncidentTimeline({ alert, incidents, className = '' }: IncidentTimelineProps) {
    const events = useMemo(() => {
        const inputAlerts = incidents || (alert ? [alert] : []);
        if (inputAlerts.length === 0) return [];

        const list: TimelineEvent[] = [];

        inputAlerts.forEach(a => {
            if (a.created_at || a.timestamp || a.time) {
                list.push({
                    ts: new Date(a.created_at || a.timestamp || a.time),
                    label: incidents ? `Incident: ${a.summary?.slice(0, 30)}...` : 'Incident Detected',
                    source: 'alert',
                    details: a.summary,
                    status: 'TRIGGERED'
                });
            }

            if (Array.isArray(a.history)) {
                a.history.forEach((h: any) => {
                    list.push({
                        ts: new Date(h.ts),
                        label: 'Update',
                        source: 'alert',
                        details: h.log || h.message,
                        status: 'INFO'
                    });
                });
            }

            if (Array.isArray(a.plan_trace)) {
                (a.plan_trace as AgentTraceEntry[]).forEach((t) => {
                    if (!t.timestamp && !a.timestamp) return;
                    list.push({
                        ts: t.timestamp ? new Date(t.timestamp) : new Date(a.timestamp || Date.now()),
                        label: incidents ? `Agent Action (${a.id})` : 'AI Agent Action',
                        source: 'agent',
                        details: t.message,
                        status: t.status
                    });
                });
            }
        });

        return list.sort((a, b) => a.ts.getTime() - b.ts.getTime());
    }, [alert, incidents]);

    if (events.length === 0) return null;

    return (
        <div className={`space-y-4 ${className}`}>
            <h4 className="text-sm font-semibold text-slate-300 border-b border-slate-700 pb-2">Attack Timeline / Replay</h4>
            <div className="relative border-l-2 border-slate-700 ml-3 space-y-6 pl-6 py-2">
                {events.map((ev, idx) => (
                    <div key={idx} className="relative">
                        <div className={`absolute -left-[31px] w-4 h-4 rounded-full border-2 ${ev.source === 'alert' ? 'bg-rose-600 border-slate-900' :
                            ev.source === 'agent' ? 'bg-sky-600 border-slate-900' :
                                'bg-slate-500 border-slate-900'
                            }`}></div>

                        <div className="flex flex-col">
                            <span className="text-xs text-slate-500 font-mono">
                                {ev.ts.toLocaleTimeString()} <span className="text-slate-600">{ev.ts.toLocaleDateString()}</span>
                            </span>
                            <span className="text-sm font-medium text-slate-200">
                                {ev.label}
                                {ev.status && <span className="ml-2 text-[10px] uppercase bg-slate-800 px-1 py-0.5 rounded text-slate-400">{ev.status}</span>}
                            </span>
                            <span className="text-xs text-slate-400 mt-0.5">
                                {ev.details}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
