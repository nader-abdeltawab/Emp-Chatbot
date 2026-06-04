import React, { useEffect, useState, useRef } from 'react';
import Navbar from '../components/layout/Navbar';
import Sidebar from '../components/layout/Sidebar';
import MessageList from '../components/chat/MessageList';
import ChatInput from '../components/chat/ChatInput';
import ScrollToBottomButton from '../components/chat/ScrollToBottomButton';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useSocket } from '../hooks/useSocket';
import { createChatSession, fetchChatHistory, fetchUserSessions } from '../services/chatService';
import toast from 'react-hot-toast';

const ChatPage: React.FC = () => {
  const { user } = useAuthStore();
  const { sessions, currentSessionId, messages, isTyping, setSessions, setCurrentSession, setMessages, createNewSession } =
    useChatStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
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

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar onToggleSidebar={() => setSidebarOpen((v) => !v)} />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          sessions={sessions}
          currentSessionId={currentSessionId}
          onSelectSession={handleSelectSession}
          onNewChat={handleNewChat}
          isOpen={sidebarOpen}
        />
        <main className="flex-1 overflow-hidden">
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2 text-xs text-slate-400">
              <div>
                {currentSessionId ? 'You are chatting with the empathetic assistant.' : 'Start a new conversation.'}
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isConnected ? 'bg-emerald-400' : isReconnecting ? 'bg-amber-400' : 'bg-rose-500'
                  }`}
                />
                <span>{isConnected ? 'Connected' : isReconnecting ? 'Reconnecting...' : 'Offline'}</span>
              </div>
            </div>
            <div ref={messagesContainerRef} className="relative flex flex-1 flex-col overflow-hidden">
              <MessageList messages={messages} isTyping={isTyping} onReachBottomChange={setIsAtBottom} />
              <ScrollToBottomButton visible={!isAtBottom} onClick={handleScrollToBottom} />
            </div>
            <ChatInput onSend={handleSend} disabled={!currentSessionId || !isConnected} />
          </div>
        </main>
      </div>
    </div>
  );
};

export default ChatPage;

