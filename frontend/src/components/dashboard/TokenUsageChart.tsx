import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import type { TimeSeriesPoint } from '../../types';
import { useLanguageStore } from '../../store/languageStore';

interface Props {
  data: TimeSeriesPoint[];
}

const TokenUsageChart: React.FC<Props> = ({ data }) => {
  const { t } = useLanguageStore();

  return (
    <div className="h-64 rounded-2xl border border-border bg-surface p-4 shadow-card">
      <div className="mb-2 text-sm font-semibold text-slate-100">{t('tokenUsageTitle')}</div>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <defs>
            <linearGradient id="colorTokens" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22c55e" stopOpacity={0.9} />
              <stop offset="95%" stopColor="#22c55e" stopOpacity={0.1} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis dataKey="date" stroke="#9ca3af" />
          <YAxis stroke="#9ca3af" />
          <Tooltip
            contentStyle={{ backgroundColor: '#020617', borderColor: '#1f2937', borderRadius: 12 }}
            labelStyle={{ color: '#e5e7eb' }}
          />
          <Bar dataKey="value" fill="url(#colorTokens)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TokenUsageChart;


