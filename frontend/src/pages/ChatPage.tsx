import React, { useEffect, useState, useRef } from 'react';
import Navbar from '../components/layout/Navbar';
import Sidebar from '../components/layout/Sidebar';
import MessageList from '../components/chat/MessageList';
import ChatInput from '../components/chat/ChatInput';
import ScrollToBottomButton from '../components/chat/ScrollToBottomButton';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useSocket } from '../hooks/useSocket';
import {
  createChatSession,
  fetchChatHistory,
  fetchUserSessions,
  deleteChatSession,
  renameChatSession,
} from '../services/chatService';
import { Download, AlertTriangle, X } from 'lucide-react';
import toast from 'react-hot-toast';

const ChatPage: React.FC = () => {
  const { user } = useAuthStore();
  const {
    sessions,
    currentSessionId,
    messages,
    isTyping,
    crisisAlertActive,
    setSessions,
    setCurrentSession,
    setMessages,
    createNewSession,
    removeSession,
    updateSessionTitle,
    setCrisisAlertActive,
  } = useChatStore();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [editPrefill, setEditPrefill] = useState('');
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  const { sendMessage, isConnected, isReconnecting } = useSocket(currentSessionId);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const list = await fetchUserSessions(user.userId);
        setSessions(list);
        if (list.length > 0) {
          setCurrentSession(list[0]._id);
          setMessages(list[0].messages ?? []);
        }
      } catch (error) {
        toast.error('Failed to load your conversations.');
      }
    };
    void load();
  }, [user, setSessions, setCurrentSession, setMessages]);

  const handleSelectSession = async (id: string) => {
    setCurrentSession(id);
    try {
      const session = await fetchChatHistory(id);
      setMessages(session.messages ?? []);
    } catch {
      toast.error('Failed to load chat history.');
    }
    setSidebarOpen(false);
  };

  const handleNewChat = async () => {
    if (!user) return;
    try {
      const session = await createChatSession(user.userId, 'New conversation');
      createNewSession(session);
    } catch {
      toast.error('Failed to create new chat.');
    }
  };

  const handleDeleteSession = async (id: string) => {
    try {
      await deleteChatSession(id);
      removeSession(id);
      toast.success('Conversation deleted.');
    } catch {
      toast.error('Failed to delete conversation.');
    }
  };

  const handleRenameSession = async (id: string, newTitle: string) => {
    try {
      await renameChatSession(id, newTitle);
      updateSessionTitle(id, newTitle);
      toast.success('Conversation renamed.');
    } catch {
      toast.error('Failed to rename conversation.');
    }
  };

  const handleSend = async (content: string) => {
    if (!currentSessionId || !user) {
      toast.error('Create or select a chat first.');
      return;
    }
    sendMessage(content, 'user');
  };

  const handleScrollToBottom = () => {
    const el = messagesContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  };

  const handleEditMessage = (content: string) => {
    setEditPrefill(content);
  };

  const handleExportChat = () => {
    if (messages.length === 0) {
      toast.error('No messages to export.');
      return;
    }

    const currentSession = sessions.find((s) => s._id === currentSessionId);
    const title = currentSession?.title ?? 'Chat history';
    const textContent = messages
      .map((m) => {
        const time = new Date(m.timestamp).toLocaleString();
        const role = m.sender === 'user' ? 'User' : 'Assistant';
        const score = m.confidence !== undefined ? ` (Empathy Score: ${Math.round(m.confidence * 100)}%)` : '';
        return `[${time}] ${role}${score}:\n${m.content}\n----------------------------------------\n`;
      })
      .join('\n');

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.replace(/[^a-zA-Z0-9\u0621-\u064A\s]/g, '')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Chat exported successfully!');
  };

  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden">
      <Navbar onToggleSidebar={() => setSidebarOpen((v) => !v)} />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          sessions={sessions}
          currentSessionId={currentSessionId}
          onSelectSession={handleSelectSession}
          onNewChat={handleNewChat}
          onDeleteSession={handleDeleteSession}
          onRenameSession={handleRenameSession}
          isOpen={sidebarOpen}
        />
        <main className="flex-1 overflow-hidden">
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2 text-xs text-slate-400">
              <div>
                {currentSessionId ? 'You are chatting with the empathetic assistant.' : 'Start a new conversation.'}
              </div>
              <div className="flex items-center gap-3">
                {currentSessionId && (
                  <button
                    type="button"
                    onClick={handleExportChat}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-slate-100 bg-surfaceMuted px-2 py-1 rounded-lg border border-border"
                    title="Export chat history as text"
                  >
                    <Download className="h-3 w-3" />
                    Export Chat
                  </button>
                )}
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isConnected ? 'bg-emerald-400' : isReconnecting ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                  />
                  <span>{isConnected ? 'Connected' : isReconnecting ? 'Reconnecting...' : 'Offline'}</span>
                </div>
              </div>
            </div>

            {/* Crisis Alert Banner */}
            {crisisAlertActive && (
              <div className="flex items-start justify-between bg-rose-500/15 border-b border-rose-500/20 px-4 py-2.5 text-xs text-rose-300 animate-in slide-in-from-top duration-300">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>
                    We noticed you might be going through a difficult time. Please reach out to your HR team or a certified mental health professional for immediate support.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCrisisAlertActive(false)}
                  className="text-rose-400 hover:text-rose-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div ref={messagesContainerRef} className="relative flex flex-1 flex-col overflow-hidden">
              <MessageList
                messages={messages}
                isTyping={isTyping}
                onReachBottomChange={setIsAtBottom}
                onEditMessage={handleEditMessage}
              />
              <ScrollToBottomButton visible={!isAtBottom} onClick={handleScrollToBottom} />
            </div>
            <ChatInput
              onSend={handleSend}
              disabled={!currentSessionId || !isConnected}
              prefillValue={editPrefill}
              onPrefillConsumed={() => setEditPrefill('')}
            />
          </div>
        </main>
      </div>
    </div>
  );
};

export default ChatPage;
