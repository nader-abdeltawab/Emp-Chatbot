import React, { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import type { ChatMessage } from '../../types';

interface MessageListProps {
  messages: ChatMessage[];
  isTyping: boolean;
  onReachBottomChange?: (isAtBottom: boolean) => void;
}

const MessageList: React.FC<MessageListProps> = ({ messages, isTyping, onReachBottomChange }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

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

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto px-4 py-4"
      aria-label="Chat messages"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        {messages.map((msg, idx) => {
          const isUser = msg.sender === 'user';
          const isStreaming = (msg as any).isStreaming === true;

          return (
            <div key={idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 shadow-card transition ${
                  isUser
                    ? 'bg-primary text-primary-foreground rounded-br-sm'
                    : 'bg-surfaceMuted text-slate-100 rounded-bl-sm'
                }`}
              >
                {/* Arabic text: force RTL so it renders correctly */}
                <div
                  className="prose prose-invert prose-xs max-w-none"
                  dir={isUser ? 'auto' : 'rtl'}
                >
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                  {/* Blinking cursor while the model is still streaming */}
                  {isStreaming && (
                    <span
                      className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-slate-300 align-middle"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="mt-1 text-[10px] text-slate-300 opacity-70">
                  {typeof msg.timestamp === 'string'
                    ? new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          );
        })}

        {/* Show dots only when typing indicator fires but no streaming bubble exists yet */}
        {isTyping && !messages.some((m) => m.sender === 'bot' && (m as any).isStreaming) && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm bg-surfaceMuted px-3 py-2 text-xs text-slate-300 shadow-card">
              <span>جاري الكتابة</span>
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
