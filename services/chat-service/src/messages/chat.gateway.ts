import { WebSocketGateway, SubscribeMessage, MessageBody, WebSocketServer, ConnectedSocket } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';

@WebSocketGateway({ cors: true })
export class ChatGateway {
    @WebSocketServer()
    server: Server;

    constructor(private readonly chatService: ChatService) { }

    @SubscribeMessage('join_room')
    handleJoinRoom(@MessageBody() roomId: string, @ConnectedSocket() client: Socket) {
        client.join(roomId);
        console.log(`User ${client.id} joined room ${roomId}`);
        return { event: 'joined', roomId };
    }

    @SubscribeMessage('send_message')
    async handleSendMessage(@MessageBody() data: { roomId: string, content: string, sender: string }, @ConnectedSocket() client: Socket) {
        const { roomId, content, sender } = data;

        try {
            // 1. Save User Message
            const chat = await this.chatService.addMessage(roomId, sender, content);

            // 2. Broadcast User Message
            const userMessage = chat.messages[chat.messages.length - 1];
            this.server.to(roomId).emit('receive_message', userMessage);

            // 3. Get AI Response
            client.emit('bot_typing', { roomId });

            const context = chat.messages.map(m => ({
                role: m.sender === 'user' ? 'user' : 'assistant',
                content: m.content
            }));

            const aiResponse = await this.chatService.getAIResponse(roomId, context);

            // 4. Save Bot Message
            const updatedChat = await this.chatService.addMessage(roomId, 'bot', aiResponse.content);
            const botMessage = updatedChat.messages[updatedChat.messages.length - 1];

            // 5. Broadcast Bot Message
            this.server.to(roomId).emit('receive_message', botMessage);

        } catch (error) {
            console.error('Error in handleSendMessage:', error);
            client.emit('error', 'Failed to process message');
        }
    }
}
