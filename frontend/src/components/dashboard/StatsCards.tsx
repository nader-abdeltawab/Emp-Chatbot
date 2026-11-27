import React from 'react';
import { MessageCircle, Users, Activity, Timer, Cpu, Hash } from 'lucide-react';
import type { AnalyticsSummary } from '../../types';
import { useLanguageStore } from '../../store/languageStore';

interface Props {
  summary: AnalyticsSummary | null;
  totalTokens: number;
  activeSessions: number;
  avgResponseMs: number | null;
  cacheHitRate: number | null;
  avgConfidence: number | null;
  avgMessageLength: number | null;
}

const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string | number;
}> = ({ icon, label, value }) => (
  <div className="rounded-2xl border border-border bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg">
    <div className="flex items-center justify-between">
      <div className="text-xs font-medium text-slate-400">{label}</div>
      <div className="text-slate-400">{icon}</div>
    </div>
    <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-50">{value}</div>
  </div>
);

const StatsCards: React.FC<Props> = ({ summary, totalTokens, activeSessions, avgResponseMs, cacheHitRate, avgConfidence, avgMessageLength }) => {
  const { t } = useLanguageStore();

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard icon={<MessageCircle className="h-4 w-4" />} label={t('totalMessages')} value={summary?.totalMessages ?? 0} />
      <StatCard icon={<Users className="h-4 w-4" />} label={t('totalUsers')} value={summary?.totalUsers ?? 0} />
      <StatCard icon={<Activity className="h-4 w-4" />} label={t('activeSessions')} value={activeSessions} />
      <StatCard icon={<Hash className="h-4 w-4" />} label={t('totalTokensMetric')} value={totalTokens} />
      <StatCard
        icon={<Timer className="h-4 w-4" />}
        label={t('avgResponseTime')}
        value={avgResponseMs != null ? `${Math.round(avgResponseMs)} ${t('msUnit')}` : t('na')}
      />
      <StatCard
        icon={<Cpu className="h-4 w-4" />}
        label={t('cacheHitRate')}
        value={cacheHitRate != null ? `${cacheHitRate.toFixed(1)}%` : t('na')}
      />
      <StatCard
        icon={<Activity className="h-4 w-4" />}
        label={t('modelConfidence')}
        value={avgConfidence != null ? `${avgConfidence.toFixed(1)}%` : t('na')}
      />
      <StatCard
        icon={<MessageCircle className="h-4 w-4" />}
        label={t('avgMessageLength')}
        value={avgMessageLength != null ? `${avgMessageLength} ${t('charsUnit')}` : t('na')}
      />
    </div>
  );
};

export default StatsCards;


