import { create } from 'zustand';
import type { ChatMessage, ChatSession, FeedbackReaction } from '../types';

interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string | null;
  messages: ChatMessage[];
  isTyping: boolean;
  isWakingUp: boolean;
  setSessions: (sessions: ChatSession[]) => void;
  setCurrentSession: (id: string | null) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  setTyping: (value: boolean) => void;
  setWakingUp: (value: boolean) => void;
  createNewSession: (session: ChatSession) => void;
  /** Append a streamed token to the last bot bubble (or create one). */
  appendToStreamingBot: (token: string) => void;
  /** Replace the streaming placeholder with the final persisted message. */
  replaceStreamingBot: (message: ChatMessage) => void;
  /** Update the title of a session. */
  updateSessionTitle: (id: string, title: string) => void;
  /** Remove a session by id. */
  removeSession: (id: string) => void;
  /** Set a thumbs up/down reaction on a message by index. */
  setMessageReaction: (msgIdx: number, reaction: FeedbackReaction) => void;
  /** Crisis alert status */
  crisisAlertActive: boolean;
  setCrisisAlertActive: (value: boolean) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  sessions: [],
  currentSessionId: null,
  messages: [],
  isTyping: false,
  isWakingUp: false,
  crisisAlertActive: false,
  setSessions: (sessions) => set({ sessions }),
  setCurrentSession: (id) => set({ currentSessionId: id, crisisAlertActive: false }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set({ messages: [...get().messages, message], isWakingUp: false }),
  setTyping: (value) => set({ isTyping: value }),
  setWakingUp: (value) => set({ isWakingUp: value }),
  createNewSession: (session) =>
    set({
      sessions: [session, ...get().sessions],
      currentSessionId: session._id,
      messages: session.messages ?? [],
      crisisAlertActive: false,
    }),

  appendToStreamingBot: (token) => {
    const msgs = get().messages;
    const last = msgs[msgs.length - 1];
    if (last && last.sender === 'bot' && last.isStreaming) {
      const updated = [...msgs];
      updated[updated.length - 1] = { ...last, content: last.content + token };
      set({ messages: updated, isTyping: false, isWakingUp: false });
    } else {
      set({
        messages: [
          ...msgs,
          {
            sender: 'bot',
            content: token,
            timestamp: new Date().toISOString(),
            isStreaming: true,
          } as ChatMessage,
        ],
        isTyping: false,
        isWakingUp: false,
      });
    }
  },

  replaceStreamingBot: (message) => {
    const msgs = get().messages;
    const idx = [...msgs].reverse().findIndex(
      (m) => m.sender === 'bot' && m.isStreaming,
    );
    if (idx !== -1) {
      const realIdx = msgs.length - 1 - idx;
      const updated = [...msgs];
      updated[realIdx] = { ...message, isStreaming: false };
      set({ messages: updated, isWakingUp: false });
    } else {
      set({ messages: [...msgs, message], isWakingUp: false });
    }
  },

  updateSessionTitle: (id, title) => {
    const sessions = get().sessions;
    const updated = sessions.map((s) => (s._id === id ? { ...s, title } : s));
    set({ sessions: updated });
  },

  removeSession: (id) => {
    const { sessions, currentSessionId } = get();
    const updated = sessions.filter((s) => s._id !== id);
    const next = currentSessionId === id ? (updated[0]?._id ?? null) : currentSessionId;
    set({ sessions: updated, currentSessionId: next, messages: currentSessionId === id ? [] : get().messages });
  },

  setMessageReaction: (msgIdx, reaction) => {
    const msgs = [...get().messages];
    if (msgs[msgIdx]) msgs[msgIdx] = { ...msgs[msgIdx], reaction };
    set({ messages: msgs });
  },

  setCrisisAlertActive: (value) => set({ crisisAlertActive: value }),
}));
