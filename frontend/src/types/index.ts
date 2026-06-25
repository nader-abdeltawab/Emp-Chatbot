export interface User {
  userId: string;
  email: string;
  name: string;
  role?: string;
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

export type FeedbackReaction = 'up' | 'down' | null;

export interface ChatMessage {
  _id?: string;
  sender: 'user' | 'bot';
  content: string;
  timestamp: string | Date;
  /** Empathy/confidence score from the model (0–1). Present on bot messages. */
  confidence?: number;
  /** Local-only: user reaction to this message */
  reaction?: FeedbackReaction;
  /** Local-only: true while the model is still streaming */
  isStreaming?: boolean;
}

export interface ChatSession {
  _id: string;
  userId: string;
  title?: string;
  messages: ChatMessage[];
  createdAt?: string;
  updatedAt?: string;
}

export interface MetricEvent {
  id: string | number;
  eventType: string;
  service: string;
  userId?: string | null;
  sessionId?: string | null;
  metadata?: Record<string, any> | null;
  timestamp: string;
}

export interface AnalyticsSummary {
  totalMessages: number;
  totalUsers: number;
  totalSessions: number;
  topEventTypes: { type: string; count: number }[];
}

export interface ServiceHealth {
  id?: string | number;
  service: string;
  status: 'healthy' | 'degraded' | 'down' | string;
  lastCheck: string;
  metadata?: Record<string, any> | null;
}

export interface TimeSeriesPoint {
  date: string;
  value: number;
}
