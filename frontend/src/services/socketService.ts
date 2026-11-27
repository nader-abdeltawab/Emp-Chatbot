import { io, Socket } from 'socket.io-client';
import type { ChatMessage } from '../types';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:3001';

export type ServerToClientEvents = {
  receive_message: (message: ChatMessage) => void;
  bot_typing: (payload: { roomId: string }) => void;
  error: (message: string) => void;
  bot_token: (payload: { roomId: string; token: string }) => void;
  bot_message_done: (message: ChatMessage) => void;
  title_updated: (payload: { roomId: string; title: string }) => void;
  crisis_alert: (payload: { roomId: string }) => void;
};

export type ClientToServerEvents = {
  join_room: (roomId: string) => void;
  send_message: (data: { roomId: string; content: string; sender: string }) => void;
};

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket'],
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 120000,
    }) as Socket<ServerToClientEvents, ClientToServerEvents>;
  }
  return socket;
}

