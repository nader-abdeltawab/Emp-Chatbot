import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { ChatSession, ChatSessionDocument } from './schemas/chat.schema';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ChatService {
    private readonly logger = new Logger(ChatService.name);

    constructor(
        @InjectModel(ChatSession.name) private chatModel: Model<ChatSessionDocument>,
        private httpService: HttpService,
        private configService: ConfigService,
    ) { }

    async createChat(userId: string, title?: string): Promise<ChatSession> {
        const newChat = new this.chatModel({ userId, title });
        return newChat.save();
    }

    async getUserChats(userId: string): Promise<ChatSession[]> {
        return this.chatModel.find({ userId }).sort({ updatedAt: -1 }).exec();
    }

    async getChat(chatId: string): Promise<ChatSession | null> {
        return this.chatModel.findById(chatId).exec();
    }

    async addMessage(chatId: string, sender: string, content: string): Promise<ChatSession> {
        const chat = await this.chatModel.findById(chatId);
        if (!chat) throw new Error('Chat not found');

        chat.messages.push({ sender, content, timestamp: new Date() });
        return chat.save();
    }

    async getAIResponse(chatId: string, context: { role: string, content: string }[]) {
        const modelServiceUrl = this.configService.get<string>('MODEL_SERVICE_URL') || 'http://localhost:50051/api/v1';

        try {
            const payload = {
                model_id: 'gpt-3.5-turbo',
                context,
                temperature: 0.7,
                max_tokens: 150
            };

            const response$ = this.httpService.post(`${modelServiceUrl}/predict`, payload);
            const response = await firstValueFrom(response$);
            return response.data;
        } catch (error) {
            this.logger.error('Error calling Model Service', error);
            return { content: 'Sorry, I am having trouble connecting to my brain right now.' };
        }
    }
}
