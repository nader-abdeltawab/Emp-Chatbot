import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import type { TimeSeriesPoint } from '../../types';
import { useLanguageStore } from '../../store/languageStore';

interface Props {
  data: TimeSeriesPoint[];
}

const MessageTrendsChart: React.FC<Props> = ({ data }) => {
  const { t } = useLanguageStore();

  return (
    <div className="h-64 rounded-2xl border border-border bg-surface p-4 shadow-card">
      <div className="mb-2 text-sm font-semibold text-slate-100">{t('messageTrendsTitle')}</div>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <defs>
            <linearGradient id="colorMessages" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis dataKey="date" stroke="#9ca3af" />
          <YAxis stroke="#9ca3af" />
          <Tooltip
            contentStyle={{ backgroundColor: '#020617', borderColor: '#1f2937', borderRadius: 12 }}
            labelStyle={{ color: '#e5e7eb' }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ r: 3, strokeWidth: 1, stroke: '#1d4ed8' }}
            activeDot={{ r: 5 }}
            fill="url(#colorMessages)"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MessageTrendsChart;


