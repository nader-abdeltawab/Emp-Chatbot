import { create } from 'zustand';
import type { AnalyticsSummary, ServiceHealth, MetricEvent, TimeSeriesPoint } from '../types';

interface DashboardState {
  summary: AnalyticsSummary | null;
  messageTrends: TimeSeriesPoint[];
  tokenUsage: TimeSeriesPoint[];
  serviceHealth: ServiceHealth[];
  recentEvents: MetricEvent[];
  setSummary: (summary: AnalyticsSummary | null) => void;
  setMessageTrends: (points: TimeSeriesPoint[]) => void;
  setTokenUsage: (points: TimeSeriesPoint[]) => void;
  setServiceHealth: (services: ServiceHealth[]) => void;
  setRecentEvents: (events: MetricEvent[]) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  summary: null,
  messageTrends: [],
  tokenUsage: [],
  serviceHealth: [],
  recentEvents: [],
  setSummary: (summary) => set({ summary }),
  setMessageTrends: (points) => set({ messageTrends: points }),
  setTokenUsage: (points) => set({ tokenUsage: points }),
  setServiceHealth: (services) => set({ serviceHealth: services }),
  setRecentEvents: (events) => set({ recentEvents: events }),
}));

