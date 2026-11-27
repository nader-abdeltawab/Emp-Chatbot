import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { useLanguageStore } from '../../store/languageStore';

export interface EmotionTrendPoint {
  date: string;
  Joy: number;
  Sadness: number;
  Anger: number;
  Fear: number;
  Crisis: number;
  Neutral: number;
}

interface Props {
  data: EmotionTrendPoint[];
}

const EmotionTrendsChart: React.FC<Props> = ({ data }) => {
  const { t } = useLanguageStore();

  return (
    <div className="h-64 rounded-2xl border border-border bg-surface p-4 shadow-card">
      <div className="mb-2 text-sm font-semibold text-slate-100">{t('emotionDistributionTitle')}</div>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis dataKey="date" stroke="#9ca3af" />
          <YAxis stroke="#9ca3af" />
          <Tooltip
            contentStyle={{ backgroundColor: '#020617', borderColor: '#1f2937', borderRadius: 12 }}
            labelStyle={{ color: '#e5e7eb' }}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: '#e5e7eb' }} />
          <Bar dataKey="Joy" stackId="a" fill="#10b981" name={t('emotionJoy')} />
          <Bar dataKey="Neutral" stackId="a" fill="#64748b" name={t('emotionNeutral')} />
          <Bar dataKey="Fear" stackId="a" fill="#eab308" name={t('emotionFear')} />
          <Bar dataKey="Anger" stackId="a" fill="#f97316" name={t('emotionAnger')} />
          <Bar dataKey="Sadness" stackId="a" fill="#3b82f6" name={t('emotionSadness')} />
          <Bar dataKey="Crisis" stackId="a" fill="#ef4444" name={t('emotionCrisis')} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default EmotionTrendsChart;

