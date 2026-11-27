import React, { useState, KeyboardEvent, useRef, useEffect } from 'react';
import { SendHorizonal, Mic, MicOff } from 'lucide-react';
import { useLanguageStore } from '../../store/languageStore';
import toast from 'react-hot-toast';

interface ChatInputProps {
  onSend: (content: string) => Promise<void> | void;
  disabled?: boolean;
  /** Pre-fill value — used when editing a previous message */
  prefillValue?: string;
  onPrefillConsumed?: () => void;
}

interface SpeechRecognitionEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const ChatInput: React.FC<ChatInputProps> = ({ onSend, disabled, prefillValue, onPrefillConsumed }) => {
  const [value, setValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const { language, isRtl, t } = useLanguageStore();

  // Handle pre-fill from edit action
  useEffect(() => {
    if (prefillValue !== undefined && prefillValue !== '') {
      setValue(prefillValue);
      onPrefillConsumed?.();
      textareaRef.current?.focus();
    }
  }, [prefillValue, onPrefillConsumed]);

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

  const toggleVoice = () => {
    const SpeechRecognitionClass =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      toast.error(t('voiceNotSupported'));
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognitionClass();
    recognition.lang = language === 'ar' ? 'ar-SA' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      setValue((v) => (v ? v + ' ' + transcript : transcript));
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      toast.error(`${t('voiceError')}: ${event.error}`);
      setIsListening(false);
    };

    recognition.onend = () => setIsListening(false);

    recognition.start();
    recognitionRef.current = recognition;
    setIsListening(true);
  };

  const canSend = value.trim().length > 0 && !disabled && !isSending;

  return (
    <div className="border-t border-border bg-surface px-4 py-3">
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        {/* Voice input button */}
        <button
          type="button"
          onClick={toggleVoice}
          title={isListening ? t('voiceListening') : t('voiceStart')}
          className={`inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border transition focus:outline-none focus:ring-2 focus:ring-primary ${
            isListening
              ? 'border-rose-500/50 bg-rose-500/20 text-rose-400 animate-pulse'
              : 'border-border bg-surfaceMuted text-slate-400 hover:bg-surface hover:text-slate-100'
          }`}
          aria-label={isListening ? t('voiceListening') : t('voiceStart')}
        >
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <div className="flex-1 rounded-2xl border border-border bg-surfaceMuted px-3 py-2 shadow-inner focus-within:ring-2 focus-within:ring-primary">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            dir={isRtl ? 'rtl' : 'ltr'}
            className="max-h-32 w-full resize-none bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none text-start"
            placeholder={t('inputPlaceholder')}
          />
          <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
            <span>{t('enterToSendHint')}</span>
            <span>{value.length}/1000</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleSend()}
          disabled={!canSend}
          className={`inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-sm font-medium shadow-card transition focus:outline-none focus:ring-2 focus:ring-primary ${
            canSend
              ? 'bg-primary text-primary-foreground hover:bg-primary/90'
              : 'cursor-not-allowed bg-surfaceMuted text-slate-500 opacity-60'
          } ${isRtl ? 'rotate-180' : ''}`}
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

