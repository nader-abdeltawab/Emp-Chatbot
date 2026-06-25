import React from 'react';
import { MessageCircle, Users, Activity, Timer, Cpu, Hash } from 'lucide-react';
import type { AnalyticsSummary } from '../../types';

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
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard icon={<MessageCircle className="h-4 w-4" />} label="Total Messages" value={summary?.totalMessages ?? 0} />
      <StatCard icon={<Users className="h-4 w-4" />} label="Total Users" value={summary?.totalUsers ?? 0} />
      <StatCard icon={<Activity className="h-4 w-4" />} label="Active Sessions" value={activeSessions} />
      <StatCard icon={<Hash className="h-4 w-4" />} label="Total Tokens" value={totalTokens} />
      <StatCard
        icon={<Timer className="h-4 w-4" />}
        label="Avg Response Time"
        value={avgResponseMs != null ? `${Math.round(avgResponseMs)} ms` : 'N/A'}
      />
      <StatCard
        icon={<Cpu className="h-4 w-4" />}
        label="Cache Hit Rate"
        value={cacheHitRate != null ? `${cacheHitRate.toFixed(1)}%` : 'N/A'}
      />
      <StatCard
        icon={<Activity className="h-4 w-4" />}
        label="Model Confidence"
        value={avgConfidence != null ? `${avgConfidence.toFixed(1)}%` : 'N/A'}
      />
      <StatCard
        icon={<MessageCircle className="h-4 w-4" />}
        label="Avg Message Length"
        value={avgMessageLength != null ? `${avgMessageLength} chars` : 'N/A'}
      />
    </div>
  );
};

export default StatsCards;

