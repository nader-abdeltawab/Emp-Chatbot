import React from 'react';
import type { MetricEvent } from '../../types';
import { AlertOctagon, ShieldAlert, AlertTriangle } from 'lucide-react';
import { formatRelativeTime } from '../../utils/date';
import { useLanguageStore } from '../../store/languageStore';

interface EscalationsViewProps {
  events: MetricEvent[];
}

const EscalationsView: React.FC<EscalationsViewProps> = ({ events }) => {
  const { language, t } = useLanguageStore();

  const escalationEvents = events.filter((ev) => 
    ['crisis_detected', 'high_risk_message', 'escalation_triggered'].includes(ev.eventType)
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
            <AlertOctagon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">{t('totalCrisisFlags')}</p>
            <p className="text-2xl font-bold text-slate-100">
              {escalationEvents.filter(e => e.eventType === 'crisis_detected').length}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">{t('highRiskMessages')}</p>
            <p className="text-2xl font-bold text-slate-100">
              {escalationEvents.filter(e => e.eventType === 'high_risk_message').length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">{t('interventions')}</p>
            <p className="text-2xl font-bold text-slate-100">
              {escalationEvents.filter(e => e.eventType === 'escalation_triggered').length}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-slate-200">{t('recentSafetyTriggers')}</h3>
        {escalationEvents.length === 0 ? (
          <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-border bg-surfaceMuted">
            <p className="text-sm text-slate-500">{t('noSafetyEvents')}</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-start text-xs text-slate-300">
              <thead className="bg-surfaceMuted text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium text-start">{t('time')}</th>
                  <th className="px-4 py-3 font-medium text-start">{t('eventType')}</th>
                  <th className="px-4 py-3 font-medium text-start">{t('sessionId')}</th>
                  <th className="px-4 py-3 font-medium text-start">{t('severity')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface">
                {escalationEvents.slice(0, 10).map((ev) => (
                  <tr key={ev.id} className="transition hover:bg-surfaceMuted/50">
                    <td className="whitespace-nowrap px-4 py-3 text-start">{formatRelativeTime(ev.timestamp, language)}</td>
                    <td className="px-4 py-3 text-start">
                      <span className="inline-flex rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-400">
                        {ev.eventType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[10px] text-slate-500 text-start">
                      {ev.sessionId ? ev.sessionId.slice(-6) : t('na')}
                    </td>
                    <td className="px-4 py-3 text-start">
                      <span className="text-rose-400 font-semibold">{t('severityHigh')}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default EscalationsView;

