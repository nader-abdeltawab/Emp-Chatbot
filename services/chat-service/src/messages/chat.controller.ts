import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';

@Controller('api/chats')
export class ChatController {
    constructor(private readonly chatService: ChatService) { }

    @Post()
    createChat(@Body() createChatDto: CreateChatDto) {
        return this.chatService.createChat(createChatDto.userId, createChatDto.title);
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
