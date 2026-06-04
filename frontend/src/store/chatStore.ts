import { create } from 'zustand';
import type { ChatMessage, ChatSession } from '../types';

interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string | null;
  messages: ChatMessage[];
  isTyping: boolean;
  setSessions: (sessions: ChatSession[]) => void;
  setCurrentSession: (id: string | null) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  setTyping: (value: boolean) => void;
  createNewSession: (session: ChatSession) => void;
  /** Append a streamed token to the last bot bubble (or create one). */
  appendToStreamingBot: (token: string) => void;
  /** Replace the streaming placeholder with the final persisted message. */
  replaceStreamingBot: (message: ChatMessage) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  sessions: [],
  currentSessionId: null,
  messages: [],
  isTyping: false,
  setSessions: (sessions) => set({ sessions }),
  setCurrentSession: (id) => set({ currentSessionId: id }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set({ messages: [...get().messages, message] }),
  setTyping: (value) => set({ isTyping: value }),
  createNewSession: (session) =>
    set({
      sessions: [session, ...get().sessions],
      currentSessionId: session._id,
      messages: session.messages ?? [],
    }),

  appendToStreamingBot: (token) => {
    const msgs = get().messages;
    const last = msgs[msgs.length - 1];
    // If the last message is already a streaming bot bubble, append to it
    if (last && last.sender === 'bot' && (last as any).isStreaming) {
      const updated = [...msgs];
      updated[updated.length - 1] = { ...last, content: last.content + token };
      set({ messages: updated, isTyping: false });
    } else {
      // Create a new streaming placeholder bubble
      set({
        messages: [
          ...msgs,
          {
            sender: 'bot',
            content: token,
            timestamp: new Date().toISOString(),
            isStreaming: true,
          } as ChatMessage & { isStreaming: boolean },
        ],
        isTyping: false,
      });
    }
  },

  replaceStreamingBot: (message) => {
    const msgs = get().messages;
    // Find the streaming placeholder and swap it for the finalised message
    const idx = [...msgs].reverse().findIndex(
      (m) => m.sender === 'bot' && (m as any).isStreaming,
    );
    if (idx !== -1) {
      const realIdx = msgs.length - 1 - idx;
      const updated = [...msgs];
      updated[realIdx] = { ...message, isStreaming: false } as ChatMessage & { isStreaming: boolean };
      set({ messages: updated });
    } else {
      // Fallback: just append
      set({ messages: [...msgs, message] });
    }
  },
}));
