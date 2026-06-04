import React, { useState, KeyboardEvent } from 'react';
import { SendHorizonal } from 'lucide-react';

interface ChatInputProps {
  onSend: (content: string) => Promise<void> | void;
  disabled?: boolean;
}

const ChatInput: React.FC<ChatInputProps> = ({ onSend, disabled }) => {
  const [value, setValue] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleSend = async () => {
    const trimmed = value.trim();
    if (!trimmed || disabled || isSending) return;
    setIsSending(true);
    try {
      await onSend(trimmed);
      setValue('');
    } finally {
      setIsSending(false);
    }
  };

  const canSend = value.trim().length > 0 && !disabled && !isSending;

  return (
    <div className="border-t border-border bg-surface px-4 py-3">
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        <div className="flex-1 rounded-2xl border border-border bg-surfaceMuted px-3 py-2 shadow-inner focus-within:ring-2 focus-within:ring-primary">
          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            className="max-h-32 w-full resize-none bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            placeholder="Ask me anything about your workday..."
          />
          <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
            <span>Press Enter to send • Shift+Enter for new line</span>
            <span>{value.length}/1000</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleSend()}
          disabled={!canSend}
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium shadow-card transition focus:outline-none focus:ring-2 focus:ring-primary ${
            canSend ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'cursor-not-allowed bg-surfaceMuted text-slate-500 opacity-60'
          }`}
          aria-label="Send message"
        >
          {isSending ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
          ) : (
            <SendHorizonal className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
};

export default ChatInput;

