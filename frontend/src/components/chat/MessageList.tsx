import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ThumbsUp, ThumbsDown, Copy, Check, Pencil } from 'lucide-react';
import type { ChatMessage, FeedbackReaction } from '../../types';
import { useChatStore } from '../../store/chatStore';
import { useLanguageStore } from '../../store/languageStore';
import { updateMessageReaction } from '../../services/chatService';
import toast from 'react-hot-toast';

interface MessageListProps {
  messages: ChatMessage[];
  isTyping: boolean;
  onReachBottomChange?: (isAtBottom: boolean) => void;
  /** Called when user wants to edit their own message */
  onEditMessage?: (content: string) => void;
}

function EmpathyBadge({ confidence }: { confidence: number }) {
  const { t } = useLanguageStore();
  const pct = Math.round(confidence * 100);
  const { label, cls } = confidence >= 0.7
    ? { label: t('highEmpathy'), cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' }
    : confidence >= 0.4
    ? { label: t('mediumEmpathy'), cls: 'bg-amber-500/20 text-amber-400 border-amber-500/30' }
    : { label: t('lowEmpathy'), cls: 'bg-rose-500/20 text-rose-400 border-rose-500/30' };

  return (
    <span
      title={`${t('empathyScore')}: ${pct}%`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${cls}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label} · {pct}%
    </span>
  );
}

const MessageList: React.FC<MessageListProps> = ({ messages, isTyping, onReachBottomChange, onEditMessage }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const { setMessageReaction, currentSessionId, isWakingUp } = useChatStore();
  const { language, isRtl, t } = useLanguageStore();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    onReachBottomChange?.(true);
  }, [messages, isTyping, onReachBottomChange]);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el || !onReachBottomChange) return;
    const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 16;
    onReachBottomChange(isAtBottom);
  };

  const handleCopy = async (content: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIdx(idx);
      toast.success(t('copied'), { duration: 1500 });
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      toast.error(t('copyFailed'));
    }
  };

  const handleReaction = async (idx: number, reaction: FeedbackReaction) => {
    if (!currentSessionId) return;
    const current = messages[idx]?.reaction;
    const nextReaction = current === reaction ? null : reaction;

    setMessageReaction(idx, nextReaction);
    try {
      await updateMessageReaction(currentSessionId, idx, nextReaction);
      if (nextReaction) toast.success(t('reactionSubmitted'), { duration: 1500 });
    } catch {
      toast.error(t('reactionFailed'));
      setMessageReaction(idx, current ?? null);
    }
  };

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto px-4 py-4"
      aria-label={t('conversations')}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        {messages.map((msg, idx) => {
          const isUser = msg.sender === 'user';

          return (
            <div key={idx} className={`group flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div className="relative max-w-[80%]">
                <div
                  className={`rounded-2xl px-3.5 py-2.5 shadow-card transition ${
                    isUser
                      ? isRtl
                        ? 'bg-primary text-primary-foreground rounded-bl-sm'
                        : 'bg-primary text-primary-foreground rounded-br-sm'
                      : isRtl
                        ? 'bg-surfaceMuted text-slate-100 rounded-br-sm'
                        : 'bg-surfaceMuted text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {/* Arabic/English markdown text */}
                  <div
                    className="prose prose-invert prose-xs max-w-none text-start leading-relaxed"
                    dir={isUser ? 'auto' : 'rtl'}
                  >
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                    {/* Blinking cursor while streaming */}
                    {msg.isStreaming && (
                      <span
                        className="mx-0.5 inline-block h-4 w-0.5 animate-pulse bg-slate-300 align-middle"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  {/* Empathy badge — only on completed bot messages with a confidence score */}
                  {!isUser && !msg.isStreaming && typeof msg.confidence === 'number' && (
                    <div className="mt-2">
                      <EmpathyBadge confidence={msg.confidence} />
                    </div>
                  )}

                  <div className="mt-1 text-[10px] text-slate-300 opacity-70 text-start">
                    {typeof msg.timestamp === 'string'
                      ? new Date(msg.timestamp).toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : msg.timestamp.toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                  </div>
                </div>

                {/* Hover action bar */}
                <div
                  className={`absolute -top-7 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 ${
                    isUser ? (isRtl ? 'left-0' : 'right-0') : (isRtl ? 'right-0' : 'left-0')
                  }`}
                >
                  {/* Copy button */}
                  <button
                    type="button"
                    onClick={() => void handleCopy(msg.content, idx)}
                    title={t('copyMessage')}
                    className="flex h-6 w-6 items-center justify-center rounded-lg bg-surface border border-border text-slate-400 transition hover:text-slate-100 hover:bg-surfaceMuted"
                  >
                    {copiedIdx === idx ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>

                  {/* Edit button — user messages only */}
                  {isUser && onEditMessage && (
                    <button
                      type="button"
                      onClick={() => onEditMessage(msg.content)}
                      title={t('editMessage')}
                      className="flex h-6 w-6 items-center justify-center rounded-lg bg-surface border border-border text-slate-400 transition hover:text-slate-100 hover:bg-surfaceMuted"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  )}

                  {/* Reactions — bot messages only */}
                  {!isUser && !msg.isStreaming && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleReaction(idx, 'up')}
                        title={t('goodResponse')}
                        className={`flex h-6 w-6 items-center justify-center rounded-lg border transition ${
                          msg.reaction === 'up'
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                            : 'bg-surface border-border text-slate-400 hover:text-emerald-400 hover:bg-surfaceMuted'
                        }`}
                      >
                        <ThumbsUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReaction(idx, 'down')}
                        title={t('poorResponse')}
                        className={`flex h-6 w-6 items-center justify-center rounded-lg border transition ${
                          msg.reaction === 'down'
                            ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                            : 'bg-surface border-border text-slate-400 hover:text-rose-400 hover:bg-surfaceMuted'
                        }`}
                      >
                        <ThumbsDown className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator dots */}
        {(isTyping || isWakingUp) && !messages.some((m) => m.sender === 'bot' && m.isStreaming) && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl bg-surfaceMuted px-3.5 py-2 text-xs text-slate-300 shadow-card">
              <span>
                {isWakingUp ? t('wakingUpAi') : t('typing')}
              </span>
              <span className="flex gap-1">
                <span className="h-1 w-1 animate-bounce rounded-full bg-slate-400" />
                <span className="h-1 w-1 animate-bounce rounded-full bg-slate-400 [animation-delay:0.1s]" />
                <span className="h-1 w-1 animate-bounce rounded-full bg-slate-400 [animation-delay:0.2s]" />
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageList;

