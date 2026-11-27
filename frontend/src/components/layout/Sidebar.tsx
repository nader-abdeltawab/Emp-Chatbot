import React, { useState, useRef, useEffect } from 'react';
import { Plus, Clock, Search, Trash2, Pencil, Check, X, MoreVertical } from 'lucide-react';
import type { ChatSession } from '../../types';
import { groupSessionsByDate, formatRelativeTime } from '../../utils/date';
import { useLanguageStore } from '../../store/languageStore';

interface SidebarProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, newTitle: string) => void;
  isOpen: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onRenameSession,
  isOpen,
}) => {
  const RENAME_MAX_LENGTH = 100;
  const { language, isRtl, t } = useLanguageStore();

  const [search, setSearch] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const editInputRef = useRef<HTMLInputElement | null>(null);

  // Focus rename input when it opens
  useEffect(() => {
    if (editingId) editInputRef.current?.focus();
  }, [editingId]);

  // Close context menu on outside click
  useEffect(() => {
    const close = () => setMenuOpenId(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  const filtered = search.trim()
    ? sessions.filter((s) =>
        (s.title ?? t('newConversationDefault')).toLowerCase().includes(search.toLowerCase()),
      )
    : sessions;

  const grouped = groupSessionsByDate(filtered);

  const startRename = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpenId(null);
    setEditingId(session._id);
    setEditValue(session.title ?? '');
  };

  const commitRename = (id: string) => {
    const trimmed = editValue.trim();
    if (!trimmed) { setEditingId(null); return; }
    if (trimmed.length > RENAME_MAX_LENGTH) return;
    onRenameSession(id, trimmed);
    setEditingId(null);
  };

  const groupLabels: Record<string, string> = {
    Today: t('today'),
    Yesterday: t('yesterday'),
    'Last 7 Days': t('last7Days'),
    Older: t('older'),
  };

  return (
    <aside
      className={`fixed inset-y-16 ${isRtl ? 'right-0 border-l' : 'left-0 border-r'} z-30 w-72 transform border-border bg-surface transition-transform duration-200 md:static md:translate-x-0 ${
        isOpen
          ? 'translate-x-0'
          : isRtl
          ? 'translate-x-full md:translate-x-0'
          : '-translate-x-full md:translate-x-0'
      }`}
      aria-label={t('conversations')}
    >
      <div className="flex h-full flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="text-sm font-semibold text-slate-200">{t('conversations')}</span>
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('newChat')}
          </button>
        </div>

        {/* Search */}
        <div className="border-b border-border px-3 py-2">
          <div className="flex items-center gap-2 rounded-xl bg-surfaceMuted px-3 py-1.5 text-xs">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchConversations')}
              className="flex-1 bg-transparent text-slate-200 placeholder:text-slate-500 outline-none"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="text-slate-500 hover:text-slate-300">
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Session list */}
        <div className="flex-1 space-y-4 overflow-y-auto px-3 py-3 text-xs">
          {filtered.length === 0 && (
            <p className="px-2 text-[11px] text-slate-500">{t('noConversations')}</p>
          )}

          {(['Today', 'Yesterday', 'Last 7 Days', 'Older'] as const).map((groupKey) => {
            const items = grouped[groupKey];
            if (!items || items.length === 0) return null;
            return (
              <div key={groupKey}>
                <div className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-wide text-slate-500">
                  <Clock className="h-3 w-3" />
                  {groupLabels[groupKey]}
                </div>
                <div className="space-y-1">
                  {items.map((session) => (
                    <div
                      key={session._id}
                      className={`group relative flex items-center rounded-lg transition ${
                        currentSessionId === session._id
                          ? 'bg-primary/10'
                          : 'hover:bg-surfaceMuted'
                      }`}
                    >
                      {editingId === session._id ? (
                        /* Inline rename input */
                        <div className="flex flex-1 flex-col px-2 py-1.5">
                          <div className="flex items-center gap-1">
                            <input
                              ref={editInputRef}
                              value={editValue}
                              maxLength={RENAME_MAX_LENGTH}
                              onChange={(e) => setEditValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(session._id);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              onClick={(e) => e.stopPropagation()}
                              className={`flex-1 rounded bg-surfaceMuted px-1.5 py-0.5 text-[13px] text-slate-100 outline-none focus:ring-1 ${
                                editValue.length >= RENAME_MAX_LENGTH
                                  ? 'focus:ring-rose-500 ring-1 ring-rose-500'
                                  : editValue.length >= RENAME_MAX_LENGTH - 10
                                  ? 'focus:ring-amber-400'
                                  : 'focus:ring-primary'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); commitRename(session._id); }}
                              disabled={editValue.trim().length === 0 || editValue.length > RENAME_MAX_LENGTH}
                              className="text-emerald-400 hover:text-emerald-300 disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setEditingId(null); }}
                              className="text-slate-500 hover:text-slate-300"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {/* Character counter */}
                          <div className={`mt-0.5 text-end text-[10px] ${
                            editValue.length >= RENAME_MAX_LENGTH
                              ? 'text-rose-400 font-medium'
                              : editValue.length >= RENAME_MAX_LENGTH - 10
                              ? 'text-amber-400'
                              : 'text-slate-600'
                          }`}>
                            {editValue.length}/{RENAME_MAX_LENGTH}
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onSelectSession(session._id)}
                            className={`flex-1 px-2.5 py-2 text-start ${
                              currentSessionId === session._id ? 'text-primary' : 'text-slate-300'
                            }`}
                          >
                            <div className="truncate text-[13px] font-medium">
                              {session.title || t('newConversationDefault')}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              {formatRelativeTime(session.updatedAt ?? session.createdAt ?? new Date().toISOString(), language)}
                            </div>
                          </button>

                          {/* Context menu trigger */}
                          <div className="relative mx-1 opacity-0 transition-opacity group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMenuOpenId(menuOpenId === session._id ? null : session._id);
                              }}
                              className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-500 hover:bg-surface hover:text-slate-300"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </button>

                            {menuOpenId === session._id && (
                              <div
                                className={`absolute ${isRtl ? 'left-0' : 'right-0'} top-7 z-50 min-w-[130px] rounded-xl border border-border bg-surface p-1 shadow-card`}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => startRename(session, e)}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-slate-300 hover:bg-surfaceMuted"
                                >
                                  <Pencil className="h-3 w-3" />
                                  {t('rename')}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setMenuOpenId(null);
                                    onDeleteSession(session._id);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-rose-400 hover:bg-rose-500/10"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  {t('delete')}
                                </button>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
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

