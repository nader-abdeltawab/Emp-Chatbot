import React, { useEffect, useMemo, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import StatsCards from '../components/dashboard/StatsCards';
import MessageTrendsChart from '../components/dashboard/MessageTrendsChart';
import TokenUsageChart from '../components/dashboard/TokenUsageChart';
import ServiceHealthList from '../components/dashboard/ServiceHealthList';
import RecentEventsTable from '../components/dashboard/RecentEventsTable';
import DashboardSidebar, { DashboardCategory } from '../components/dashboard/DashboardSidebar';
import EscalationsView from '../components/dashboard/EscalationsView';
import { useDashboardStore } from '../store/dashboardStore';
import { fetchAnalyticsSummary, fetchEvents, fetchServiceHealth } from '../services/metricsService';
import type { MetricEvent, TimeSeriesPoint } from '../types';
import toast from 'react-hot-toast';
import EmotionTrendsChart, { EmotionTrendPoint } from '../components/dashboard/EmotionTrendsChart';

import { useLanguageStore } from '../store/languageStore';

function buildEmotionTrends(events: MetricEvent[]): EmotionTrendPoint[] {
  const map = new Map<string, Record<string, number>>();
  events.forEach((ev) => {
    const dateKey = new Date(ev.timestamp).toLocaleDateString();
    if (!map.has(dateKey)) {
      map.set(dateKey, { Joy: 0, Sadness: 0, Anger: 0, Fear: 0, Crisis: 0, Neutral: 0 });
    }
    const emotion = (ev.metadata?.emotion as string) || 'Neutral';
    const dayData = map.get(dateKey)!;
    if (emotion in dayData) {
      dayData[emotion]++;
    } else {
      dayData.Neutral++;
    }
  });

  return Array.from(map.entries())
    .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
    .map(([date, val]) => ({
      date,
      ...val,
    })) as EmotionTrendPoint[];
}



function buildDailySeries(events: MetricEvent[], field: 'count' | 'tokens'): TimeSeriesPoint[] {
  const map = new Map<string, number>();
  events.forEach((ev) => {
    const dateKey = new Date(ev.timestamp).toLocaleDateString();
    const prev = map.get(dateKey) ?? 0;
    if (field === 'count') {
      map.set(dateKey, prev + 1);
    } else {
      const tokens = typeof ev.metadata?.tokensUsed === 'number' ? ev.metadata.tokensUsed : 0;
      map.set(dateKey, prev + tokens);
    }
  });
  return Array.from(map.entries())
    .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
    .map(([date, value]) => ({ date, value }));
}

const DashboardPage: React.FC = () => {
  const { summary, messageTrends, tokenUsage, serviceHealth, recentEvents, setSummary, setMessageTrends, setTokenUsage, setServiceHealth, setRecentEvents } =
    useDashboardStore();
  const { language, isRtl, t } = useLanguageStore();
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<DashboardCategory>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [emotionTrends, setEmotionTrends] = useState<EmotionTrendPoint[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const [summaryRes, eventsMessagesRes, eventsTokensRes, healthRes, recentRes, emotionRes] = await Promise.all([
          fetchAnalyticsSummary(),
          fetchEvents({ eventType: 'message_sent', limit: 500 }),
          fetchEvents({ eventType: 'ai_response_generated', limit: 500 }),
          fetchServiceHealth(),
          fetchEvents({ limit: 20 }),
          fetchEvents({ eventType: 'emotion_detected', limit: 500 }),
        ]);

        setSummary(summaryRes);
        setMessageTrends(buildDailySeries(eventsMessagesRes.events, 'count'));
        setTokenUsage(buildDailySeries(eventsTokensRes.events, 'tokens'));
        setServiceHealth(healthRes.services);
        setRecentEvents(recentRes.events);
        setEmotionTrends(buildEmotionTrends(emotionRes.events));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [setSummary, setMessageTrends, setTokenUsage, setServiceHealth, setRecentEvents]);

  useEffect(() => {
    const healthInterval = setInterval(async () => {
      const res = await fetchServiceHealth();
      setServiceHealth(res.services);
    }, 30000);

    const eventsInterval = setInterval(async () => {
      const res = await fetchEvents({ limit: 20 });
      // Find new escalation events not currently in dashboardStore
      const currentIds = new Set(useDashboardStore.getState().recentEvents.map((e) => String(e.id)));
      res.events.forEach((ev) => {
        if (ev.eventType === 'escalation_triggered' && !currentIds.has(String(ev.id))) {
          toast.error(`🚨 Crisis Escalation Detected! Session: ${ev.sessionId ?? 'N/A'}`);
        }
      });
      setRecentEvents(res.events);
    }, 10000);

    return () => {
      clearInterval(healthInterval);
      clearInterval(eventsInterval);
    };
  }, [setServiceHealth, setRecentEvents]);

  const totalTokens = useMemo(
    () => tokenUsage.reduce((sum, p) => sum + p.value, 0),
    [tokenUsage],
  );

  const activeSessions = useMemo(() => {
    const sessions = new Set<string>();
    recentEvents.forEach((ev) => {
      if (ev.sessionId) sessions.add(ev.sessionId);
    });
    return sessions.size;
  }, [recentEvents]);

  const avgResponseMs = useMemo(() => {
    const relevant = recentEvents.filter((ev) => ev.eventType === 'ai_response_generated');
    if (!relevant.length) return null;
    const total = relevant.reduce((sum, ev) => {
      const ms = typeof ev.metadata?.latencyMs === 'number' ? ev.metadata.latencyMs : 0;
      return sum + ms;
    }, 0);
    return total / relevant.length;
  }, [recentEvents]);

  const avgConfidence = useMemo(() => {
    const relevant = recentEvents.filter((ev) => ev.eventType === 'ai_response_generated');
    if (!relevant.length) return null;
    const total = relevant.reduce((sum, ev) => {
      const conf = typeof ev.metadata?.confidence === 'number' ? ev.metadata.confidence : 1.0;
      return sum + conf;
    }, 0);
    return (total / relevant.length) * 100;
  }, [recentEvents]);

  const avgMessageLength = useMemo(() => {
    const relevant = recentEvents.filter((ev) => ev.eventType === 'message_sent' && ev.metadata?.sender === 'user');
    if (!relevant.length) return null;
    const total = relevant.reduce((sum, ev) => {
      const len = typeof ev.metadata?.length === 'number' ? ev.metadata.length : 0;
      return sum + len;
    }, 0);
    return Math.round(total / relevant.length);
  }, [recentEvents]);

  const cacheHitRate = useMemo(() => {
    const cacheEvents = recentEvents.filter(
      (ev) => ev.eventType === 'cache_hit' || ev.eventType === 'cache_miss',
    );
    if (!cacheEvents.length) return null;
    const hits = cacheEvents.filter((ev) => ev.eventType === 'cache_hit').length;
    return (hits / cacheEvents.length) * 100;
  }, [recentEvents]);

  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>
      <Navbar onToggleSidebar={() => setSidebarOpen((v) => !v)} />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <DashboardSidebar
          activeCategory={activeCategory}
          onSelectCategory={(cat) => {
            setActiveCategory(cat);
            setSidebarOpen(false);
          }}
          isOpen={sidebarOpen}
        />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-screen-2xl px-4 py-4">
            {loading ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-24 animate-pulse rounded-2xl bg-surfaceMuted" />
                  ))}
                </div>
                <div className="grid gap-4 lg:grid-cols-3">
                  <div className="h-64 animate-pulse rounded-2xl bg-surfaceMuted lg:col-span-2" />
                  <div className="h-64 animate-pulse rounded-2xl bg-surfaceMuted" />
                </div>
                <div className="grid gap-4 lg:grid-cols-3">
                  <div className="h-64 animate-pulse rounded-2xl bg-surfaceMuted lg:col-span-2" />
                  <div className="h-64 animate-pulse rounded-2xl bg-surfaceMuted" />
                </div>
              </div>
            ) : (
              <div className="animate-in fade-in duration-300">
                {activeCategory === 'overview' && (
                  <div className="space-y-4">
                    <StatsCards
                      summary={summary}
                      totalTokens={totalTokens}
                      activeSessions={activeSessions}
                      avgResponseMs={avgResponseMs}
                      cacheHitRate={cacheHitRate}
                      avgConfidence={avgConfidence}
                      avgMessageLength={avgMessageLength}
                    />
                    <div className="grid gap-4 lg:grid-cols-3">
                      <div className="lg:col-span-2">
                        <RecentEventsTable events={recentEvents} />
                      </div>
                      <div>
                        <ServiceHealthList services={serviceHealth} />
                      </div>
                    </div>
                  </div>
                )}

                {activeCategory === 'analytics' && (
                  <div className="grid gap-4 lg:grid-cols-2">
                    <MessageTrendsChart data={messageTrends} />
                    <TokenUsageChart data={tokenUsage} />
                    <div className="lg:col-span-2">
                      <EmotionTrendsChart data={emotionTrends} />
                    </div>
                  </div>
                )}

                {activeCategory === 'health' && (
                  <div className="grid gap-4 lg:grid-cols-2">
                    <ServiceHealthList services={serviceHealth} />
                  </div>
                )}

                {activeCategory === 'escalations' && (
                  <EscalationsView events={recentEvents} />
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardPage;

