import React from 'react';
import { Plus, Clock } from 'lucide-react';
import type { ChatSession } from '../../types';
import { groupSessionsByDate, formatRelativeTime } from '../../utils/date';

interface SidebarProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  isOpen: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  isOpen,
}) => {
  const grouped = groupSessionsByDate(sessions);

  return (
    <aside
      className={`fixed inset-y-16 left-0 z-30 w-72 transform border-r border-border bg-surface transition-transform duration-200 md:static md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      }`}
      aria-label="Chat sessions"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="text-sm font-semibold text-slate-200">Conversations</span>
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex items-center gap-1 rounded-xl bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <Plus className="h-3 w-3" />
            New chat
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-3 py-3 text-xs">
          {(['Today', 'Yesterday', 'Last 7 Days', 'Older'] as const).map((group) => {
            const items = grouped[group];
            if (!items || items.length === 0) return null;
            return (
              <div key={group}>
                <div className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-wide text-slate-500">
                  <Clock className="h-3 w-3" />
                  {group}
                </div>
                <div className="space-y-1">
                  {items.map((session) => (
                    <button
                      key={session._id}
                      type="button"
                      onClick={() => onSelectSession(session._id)}
                      className={`w-full rounded-lg px-2.5 py-2 text-left transition ${
                        currentSessionId === session._id
                          ? 'bg-primary/10 text-primary'
                          : 'text-slate-300 hover:bg-surfaceMuted'
                      }`}
                    >
                      <div className="truncate text-[13px] font-medium">
                        {session.title || 'New conversation'}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {formatRelativeTime(session.updatedAt ?? session.createdAt ?? new Date().toISOString())}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;

