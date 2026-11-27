import {
    WebSocketGateway,
    SubscribeMessage,
    MessageBody,
    WebSocketServer,
    ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';
import { ContextCacheService } from '../redis/context.cache';

@WebSocketGateway({ cors: true })
export class ChatGateway {
    @WebSocketServer()
    server: Server;

    constructor(
        private readonly chatService: ChatService,
        private readonly contextCache: ContextCacheService,
    ) { }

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
            // 1. Persist user message to MongoDB
            const chat = await this.chatService.addMessage(roomId, sender, content);

            // Crisis detection
            const lowerContent = content.toLowerCase();
            const crisisKeywords = ['انتحار', 'موت', 'اقتل', 'اموت'];
            if (sender === 'user' && crisisKeywords.some(kw => lowerContent.includes(kw))) {
                this.server.to(roomId).emit('crisis_alert', { roomId });
            }

            // Emit auto-generated title on first message
            this.server.to(roomId).emit('title_updated', { roomId, title: chat.title });

            // 2. Broadcast user message back to room
            const userMessage = chat.messages[chat.messages.length - 1];
            this.server.to(roomId).emit('receive_message', userMessage);

            // 3. Signal typing indicator
            this.server.to(roomId).emit('bot_typing', { roomId });

            // 4. Build context — try Redis cache first
            let context = await this.contextCache.getContext(roomId);

            if (context === null) {
                // Cache miss: seed from full DB history (already includes the user message we just saved)
                console.log(`[ContextCache] Miss for ${roomId} — seeding from DB`);
                context = await this.contextCache.seedFromHistory(roomId, chat.messages);
            } else {
                // Cache hit: append only the new user message
                await this.contextCache.appendMessages(roomId, [
                    { role: 'user', content },
                ]);
                context = [...context, { role: 'user' as const, content }];
            }

            // 5. Call model
            const aiResponse = await this.chatService.getAIResponse(roomId, context);
            const fullResponse: string = aiResponse.content;
            const confidence = aiResponse.confidence_score ?? aiResponse.confidence;

            // 6. Persist bot response to MongoDB
            const updatedChat = await this.chatService.addMessage(roomId, 'bot', fullResponse, confidence);
            const botMessage = updatedChat.messages[updatedChat.messages.length - 1];

            // 7. Append bot response to Redis cache
            await this.contextCache.appendMessages(roomId, [
                { role: 'assistant', content: fullResponse },
            ]);

            // 8. Deliver complete message to room
            this.server.to(roomId).emit('bot_message_done', botMessage);

        } catch (error) {
            console.error('Error in handleSendMessage:', error);
            client.emit('error', 'Failed to process message');
        }
    }
}
