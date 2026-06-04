import { apiClient } from './apiClient';
import type { AnalyticsSummary, MetricEvent, ServiceHealth } from '../types';

export async function fetchAnalyticsSummary(params?: { startDate?: string; endDate?: string }): Promise<AnalyticsSummary> {
  const res = await apiClient.get<AnalyticsSummary>('/metrics/analytics/summary', {
    params,
  });
  return res.data;
}

export async function fetchEvents(params?: {
  eventType?: string;
  service?: string;
  userId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}): Promise<{ events: MetricEvent[]; total: number; page: number; limit: number }> {
  const res = await apiClient.get('/metrics/events', {
    params,
  });
  return res.data;
}

export async function fetchServiceHealth(): Promise<{ services: ServiceHealth[] }> {
  const res = await apiClient.get<{ services: ServiceHealth[] }>('/metrics/health');
  return res.data;
}

