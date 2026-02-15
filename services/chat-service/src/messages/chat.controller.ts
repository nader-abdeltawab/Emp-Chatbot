import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { ChatService } from './chat.service';

@Controller('api/chats')
export class ChatController {
    constructor(private readonly chatService: ChatService) { }

    @Post()
    createChat(@Body() body: { userId: string; title?: string }) {
        return this.chatService.createChat(body.userId, body.title);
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
