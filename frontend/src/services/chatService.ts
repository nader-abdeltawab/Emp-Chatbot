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

export async function deleteChatSession(sessionId: string): Promise<void> {
  await apiClient.delete(`/chat/${encodeURIComponent(sessionId)}`);
}

export async function renameChatSession(sessionId: string, title: string): Promise<ChatSession> {
  const res = await apiClient.patch<ChatSession>(`/chat/${encodeURIComponent(sessionId)}/title`, { title });
  return res.data;
}

export async function updateMessageReaction(sessionId: string, messageIndex: number, reaction: string | null): Promise<void> {
  await apiClient.patch(`/chat/${encodeURIComponent(sessionId)}/message/${messageIndex}/reaction`, { reaction });
}


