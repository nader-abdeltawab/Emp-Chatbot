import type { ChatSession } from '../types';

export function formatRelativeTime(date: string | Date) {
  const d = typeof date === 'string' ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const minutes = Math.round(diff / (1000 * 60));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  return `${days}d ago`;
}

export function groupSessionsByDate(sessions: ChatSession[]) {
  const groups: Record<string, ChatSession[]> = {
    Today: [],
    Yesterday: [],
    'Last 7 Days': [],
    Older: [],
  };

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);
  const startOfWeek = new Date(startOfToday.getTime() - 7 * 24 * 60 * 60 * 1000);

  sessions.forEach((session) => {
    const updated = session.updatedAt ? new Date(session.updatedAt) : new Date();
    if (updated >= startOfToday) {
      groups.Today.push(session);
    } else if (updated >= startOfYesterday) {
      groups.Yesterday.push(session);
    } else if (updated >= startOfWeek) {
      groups['Last 7 Days'].push(session);
    } else {
      groups.Older.push(session);
    }
  });

  return groups;
}

