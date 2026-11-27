import React from 'react';
import type { MetricEvent } from '../../types';
import { useLanguageStore } from '../../store/languageStore';

interface Props {
  events: MetricEvent[];
}

const badgeColor = (type: string) => {
  if (type === 'message_sent') return 'bg-blue-500/15 text-blue-300 border-blue-500/40';
  if (type === 'chat_created') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
  if (type === 'ai_response_generated') return 'bg-purple-500/15 text-purple-300 border-purple-500/40';
  if (type === 'crisis_detected') return 'bg-rose-500/15 text-rose-300 border-rose-500/40';
  if (type === 'emotion_detected') return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
  return 'bg-slate-500/10 text-slate-300 border-slate-500/30';
};

const RecentEventsTable: React.FC<Props> = ({ events }) => {
  const { language, t } = useLanguageStore();

  const getEventLabel = (type: string) => {
    switch (type) {
      case 'message_sent':
        return t('eventMessageSent');
      case 'chat_created':
        return t('eventChatCreated');
      case 'ai_response_generated':
        return t('eventAiGenerated');
      case 'emotion_detected':
        return t('eventEmotionDetected');
      case 'crisis_detected':
        return t('eventCrisisDetected');
      default:
        return type;
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 shadow-card">
      <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-100">
        <span>{t('recentEventsTitle')}</span>
        <span className="text-xs text-slate-500">{t('lastEventsCount', { count: events.length })}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-start text-xs">
          <thead className="border-b border-border text-[11px] uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2.5 text-start">{t('timestamp')}</th>
              <th className="px-3 py-2.5 text-start">{t('eventType')}</th>
              <th className="px-3 py-2.5 text-start">{t('service')}</th>
              <th className="px-3 py-2.5 text-start">{t('details')}</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id} className="border-b border-border/60 last:border-0 hover:bg-surfaceMuted/40 transition">
                <td className="whitespace-nowrap px-3 py-2 text-slate-300 text-start">
                  {new Date(event.timestamp).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US', { dateStyle: 'short', timeStyle: 'short' })}
                </td>
                <td className="px-3 py-2 text-start">
                  <span
                    className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${badgeColor(
                      event.eventType,
                    )}`}
                  >
                    {getEventLabel(event.eventType)}
                  </span>
                </td>
                <td className="px-3 py-2 text-slate-300 text-start">{event.service}</td>
                <td className="max-w-xs px-3 py-2 text-[11px] text-slate-400 text-start font-mono">
                  {event.metadata ? JSON.stringify(event.metadata) : '-'}
                </td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-xs text-slate-500">
                  {t('noEventsYet')}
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


