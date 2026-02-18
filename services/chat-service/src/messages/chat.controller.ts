import { Controller, Post, Get, Body, Param, Query, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';

@Controller('api/chat')
export class ChatController {
    constructor(private readonly chatService: ChatService) { }

    @Post()
    createChat(@Body() createChatDto: CreateChatDto) {
        return this.chatService.createChat(createChatDto.userId, createChatDto.title);
    }

    @Post('message')
    async sendMessage(@Body() body: { userId: string, sessionId: string, message: string }) {
        // 1. Add user message
        const chat = await this.chatService.addMessage(body.sessionId, 'user', body.message);

        // 2. Get AI Response (mock or real)
        let context = chat.messages.map(m => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.content
        }));

        // --- CONTEXT NORMALIZATION ---
        // 1. Ensure it starts with 'user'
        while (context.length > 0 && context[0].role !== 'user') {
            context.shift();
        }

        // 2. Ensure roles alternate (deduplicate consecutive roles)
        const normalizedContext: { role: string, content: string }[] = [];
        for (const msg of context) {
            if (normalizedContext.length === 0 || normalizedContext[normalizedContext.length - 1].role !== msg.role) {
                normalizedContext.push(msg);
            } else {
                // If consecutive same role, append content to previous message
                normalizedContext[normalizedContext.length - 1].content += "\n" + msg.content;
            }
        }

        const aiResponse = await this.chatService.getAIResponse(body.sessionId, normalizedContext);

        // 3. Add bot message
        await this.chatService.addMessage(body.sessionId, 'bot', aiResponse.content);

        return {
            response: aiResponse.content,
            userId: body.userId,
            sessionId: body.sessionId,
            timestamp: new Date()
        };
    }

    @Get('history')
    async getHistory(@Query('sessionId') sessionId: string) {
        return this.chatService.getChat(sessionId);
    }

    @Get('user/:userId')
    getChats(@Param('userId') userId: string) {
        return this.chatService.getUserChats(userId);
    }

    @Get(':chatId')
    getChat(@Param('chatId') chatId: string) {
        return this.chatService.getChat(chatId);
    }

}
