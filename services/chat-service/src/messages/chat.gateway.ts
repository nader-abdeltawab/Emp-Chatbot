import {
    WebSocketGateway,
    SubscribeMessage,
    MessageBody,
    WebSocketServer,
    ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';

@WebSocketGateway({ cors: true })
export class ChatGateway {
    @WebSocketServer()
    server: Server;

    constructor(private readonly chatService: ChatService) { }

    @SubscribeMessage('join_room')
    handleJoinRoom(
        @MessageBody() roomId: string,
        @ConnectedSocket() client: Socket,
    ) {
        client.join(roomId);
        console.log(`User ${client.id} joined room ${roomId}`);
        return { event: 'joined', roomId };
    }

    @SubscribeMessage('send_message')
    async handleSendMessage(
        @MessageBody() data: { roomId: string; content: string; sender: string },
        @ConnectedSocket() client: Socket,
    ) {
        const { roomId, content, sender } = data;

        try {
            // 1. Persist user message
            const chat = await this.chatService.addMessage(roomId, sender, content);

            // 2. Broadcast user message back to room
            const userMessage = chat.messages[chat.messages.length - 1];
            this.server.to(roomId).emit('receive_message', userMessage);

            // 3. Signal typing indicator
            this.server.to(roomId).emit('bot_typing', { roomId });

            // 4. Build normalised context
            const rawContext = chat.messages.map((m) => ({
                role: m.sender === 'user' ? 'user' : 'assistant',
                content: m.content,
            }));

            // Ensure context starts with 'user' and roles alternate
            const context: { role: string; content: string }[] = [];
            for (const msg of rawContext) {
                if (context.length === 0 && msg.role !== 'user') continue;
                if (context.length > 0 && context[context.length - 1].role === msg.role) {
                    context[context.length - 1].content += '\n' + msg.content;
                } else {
                    context.push(msg);
                }
            }

            // 5. Stream tokens — each Arabic token is pushed to the room immediately
            const { content: fullResponse } = await this.chatService.getAIResponseStream(
                roomId,
                context,
                (token: string) => {
                    // Emit each token to every client in the room
                    this.server.to(roomId).emit('bot_token', { roomId, token });
                },
            );

            // 6. Persist the complete bot response
            const updatedChat = await this.chatService.addMessage(roomId, 'bot', fullResponse);
            const botMessage = updatedChat.messages[updatedChat.messages.length - 1];

            // 7. Signal stream completion so the frontend finalises the bubble
            this.server.to(roomId).emit('bot_message_done', botMessage);

        } catch (error) {
            console.error('Error in handleSendMessage:', error);
            client.emit('error', 'Failed to process message');
        }
    }
}

