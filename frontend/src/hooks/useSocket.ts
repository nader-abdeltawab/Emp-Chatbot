import { useEffect, useState, useRef } from 'react';
import { getSocket } from '../services/socketService';
import { useChatStore } from '../store/chatStore';
import type { ChatMessage } from '../types';
import toast from 'react-hot-toast';

export function useSocket(sessionId: string | null) {
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const { addMessage, setTyping, appendToStreamingBot, replaceStreamingBot, setWakingUp } =
    useChatStore();
  const wakeUpTimerRef = useRef<NodeJS.Timeout | null>(null);

  const clearWakeUpTimer = () => {
    if (wakeUpTimerRef.current) {
      clearTimeout(wakeUpTimerRef.current);
      wakeUpTimerRef.current = null;
    }
  };

  useEffect(() => {
    const socket = getSocket();
    
    // Sync state immediately in case the socket is already connected
    setIsConnected(socket.connected);

    const handleConnect = () => {
      setIsConnected(true);
      setIsReconnecting(false);
      if (sessionId) socket.emit('join_room', sessionId);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
      setIsReconnecting(true);
    };

    const handleConnectError = () => setIsReconnecting(true);

    // User messages and legacy bot messages (non-streaming path)
    const handleReceiveMessage = (message: ChatMessage) => {
      if (message.sender === 'bot') {
        clearWakeUpTimer();
      }
      addMessage({
        ...message,
        // Cast to unknown first — socket data may arrive without a timestamp
        timestamp: (message.timestamp as string | Date | undefined) ?? new Date().toISOString(),
      });
      setTyping(false);
    };

    // Each Arabic token as it arrives from the model
    const handleBotToken = ({ token }: { roomId: string; token: string }) => {
      clearWakeUpTimer();
      appendToStreamingBot(token);
    };

    // Final persisted message — replaces the streaming placeholder
    const handleBotMessageDone = (message: ChatMessage) => {
      clearWakeUpTimer();
      replaceStreamingBot({
        ...message,
        timestamp: (message.timestamp as string | Date | undefined) ?? new Date().toISOString(),
      });
      setTyping(false);
    };

    const handleBotTyping = () => setTyping(true);

    const handleTitleUpdated = ({ roomId, title }: { roomId: string; title: string }) => {
      useChatStore.getState().updateSessionTitle(roomId, title);
    };

    const handleCrisisAlert = () => {
      useChatStore.getState().setCrisisAlertActive(true);
    };

    // Socket.IO error event passes Error objects; custom server errors may be strings
    const handleError = (err: Error | string) => {
      clearWakeUpTimer();
      setWakingUp(false);
      const msg = err instanceof Error ? err.message : err;
      toast.error(msg || 'Chat error');
      setTyping(false);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('receive_message', handleReceiveMessage);
    socket.on('bot_token', handleBotToken);
    socket.on('bot_message_done', handleBotMessageDone);
    socket.on('bot_typing', handleBotTyping);
    socket.on('title_updated', handleTitleUpdated);
    socket.on('crisis_alert', handleCrisisAlert);
    socket.on('error', handleError);

    if (!socket.connected) {
      socket.connect();
    } else if (sessionId) {
      socket.emit('join_room', sessionId);
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('receive_message', handleReceiveMessage);
      socket.off('bot_token', handleBotToken);
      socket.off('bot_message_done', handleBotMessageDone);
      socket.off('bot_typing', handleBotTyping);
      socket.off('title_updated', handleTitleUpdated);
      socket.off('crisis_alert', handleCrisisAlert);
      socket.off('error', handleError);
      clearWakeUpTimer();
    };
  }, [sessionId, addMessage, setTyping, appendToStreamingBot, replaceStreamingBot, setWakingUp]);

  const sendMessage = (content: string, sender: 'user' | 'bot' = 'user', roomIdOverride?: string) => {
    const effectiveRoomId = roomIdOverride ?? sessionId;
    if (!effectiveRoomId) return;
    const socket = getSocket();
    if (!socket.connected) {
      toast.error('Not connected. Please wait, reconnecting…');
      return;
    }
    // Join the room first if we're using an override (freshly created session)
    if (roomIdOverride && roomIdOverride !== sessionId) {
      socket.emit('join_room', roomIdOverride);
    }
    socket.emit('send_message', { roomId: effectiveRoomId, content, sender });
    
    if (sender === 'user') {
      clearWakeUpTimer();
      wakeUpTimerRef.current = setTimeout(() => {
        setWakingUp(true);
      }, 5000);
    }
  };

  return { isConnected, isReconnecting, sendMessage };
}
