import { apiClient } from './apiClient';
import type { ChatSession } from '../types';

export async function fetchUserSessions(userId: string): Promise<ChatSession[]> {
  const res = await apiClient.get<ChatSession[]>(`/chat/user/${encodeURIComponent(userId)}`);
  return res.data;
}

export async function createChatSession(userId: string, title?: string): Promise<ChatSession> {
  const res = await apiClient.post<ChatSession>('/chat', { userId, title });
  return res.data;
}

export async function fetchChatHistory(sessionId: string): Promise<ChatSession> {
  const res = await apiClient.get<ChatSession>('/chat/history', {
    params: { sessionId },
  });
  return res.data;
}

export async function sendChatMessageREST(input: {
  userId: string;
  sessionId: string;
  message: string;
}): Promise<{
  response: string;
  userId: string;
  sessionId: string;
  timestamp: string;
}> {
  const res = await apiClient.post('/chat/message', input);
  return res.data;
}

