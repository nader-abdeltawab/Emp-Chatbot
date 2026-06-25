import { Controller, Post, Get, Delete, Patch, Body, Param, Query, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { RenameChatDto } from './dto/rename-chat.dto';
import { UpdateReactionDto } from './dto/update-reaction.dto';

@Controller('api/chat')
export class ChatController {
    constructor(private readonly chatService: ChatService) { }

    @Post()
    @HttpCode(HttpStatus.OK)
    createChat(@Body() createChatDto: CreateChatDto) {
        return this.chatService.createChat(createChatDto.userId, createChatDto.title);
    }

    @Post('message')
    @HttpCode(HttpStatus.OK)
    async sendMessage(@Body() body: SendMessageDto) {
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
        if (!sessionId) {
            throw new BadRequestException('sessionId query parameter is required');
        }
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

    @Delete(':chatId')
    async deleteChat(@Param('chatId') chatId: string) {
        await this.chatService.deleteChat(chatId);
        return { success: true };
    }

    @Patch(':chatId/title')
    async renameChat(
        @Param('chatId') chatId: string,
        @Body() body: RenameChatDto,
    ) {
        return this.chatService.renameChat(chatId, body.title);
    }

    @Patch(':chatId/message/:messageIndex/reaction')
    async updateReaction(
        @Param('chatId') chatId: string,
        @Param('messageIndex') messageIndex: string,
        @Body() body: UpdateReactionDto,
    ) {
        return this.chatService.updateMessageReactionByIndex(chatId, parseInt(messageIndex, 10), body.reaction);
    }

}

