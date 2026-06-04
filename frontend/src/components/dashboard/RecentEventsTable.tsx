import React from 'react';
import type { MetricEvent } from '../../types';

interface Props {
  events: MetricEvent[];
}

const badgeColor = (type: string) => {
  if (type === 'message_sent') return 'bg-blue-500/15 text-blue-300 border-blue-500/40';
  if (type === 'chat_created') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
  if (type === 'ai_response_generated') return 'bg-purple-500/15 text-purple-300 border-purple-500/40';
  return 'bg-slate-500/10 text-slate-300 border-slate-500/30';
};

const RecentEventsTable: React.FC<Props> = ({ events }) => {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4 shadow-card">
      <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-100">
        <span>Recent Events</span>
        <span className="text-xs text-slate-500">Last {events.length} events • Auto-updates every 10s</span>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-xs">
          <thead className="border-b border-border text-[11px] uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-2 py-2">Timestamp</th>
              <th className="px-2 py-2">Event Type</th>
              <th className="px-2 py-2">Service</th>
              <th className="px-2 py-2">Details</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id} className="border-b border-border/60 last:border-0">
                <td className="whitespace-nowrap px-2 py-2 text-slate-300">
                  {new Date(event.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </td>
                <td className="px-2 py-2">
                  <span
                    className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${badgeColor(
                      event.eventType,
                    )}`}
                  >
                    {event.eventType}
                  </span>
                </td>
                <td className="px-2 py-2 text-slate-300">{event.service}</td>
                <td className="max-w-xs px-2 py-2 text-[11px] text-slate-400">
                  {event.metadata ? JSON.stringify(event.metadata) : '-'}
                </td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr>
                <td colSpan={4} className="px-2 py-6 text-center text-xs text-slate-500">
                  No events yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RecentEventsTable;

