import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { ChatSession, ChatSessionDocument } from './schemas/chat.schema';
import { firstValueFrom } from 'rxjs';
import { MetricsClient } from './metrics.client';

@Injectable()
export class ChatService {
    private readonly logger = new Logger(ChatService.name);

    constructor(
        @InjectModel(ChatSession.name) private chatModel: Model<ChatSessionDocument>,
        private httpService: HttpService,
        private configService: ConfigService,
        private metricsClient: MetricsClient,
    ) { }

    async createChat(userId: string, title?: string): Promise<ChatSession> {
        try {
            const newChat = new this.chatModel({ userId, title });
            const savedChat = await newChat.save();
            await this.metricsClient.reportEvent('chat_created', userId, savedChat._id.toString(), { title });
            return savedChat;
        } catch (error) {
            this.logger.error(`Failed to create chat: ${error.message}`, error.stack);
            throw error;
        }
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
        const savedChat = await chat.save();

        await this.metricsClient.reportEvent('message_sent', chat.userId, chatId, { sender, length: content.length });

        return savedChat;
    }

    /**
     * Streams tokens from model-service /predict/stream via SSE.
     * Calls `onToken` for each Arabic token received, then resolves
     * with the full assembled response string.
     */
    async getAIResponseStream(
        chatId: string,
        context: { role: string; content: string }[],
        onToken: (token: string) => void,
    ): Promise<{ content: string; tokens_used: number }> {
        const modelServiceUrl =
            this.configService.get<string>('MODEL_SERVICE_URL') || 'http://localhost:50051/api/v1';

        const payload = {
            model_id: 'qwen3b-ar',
            context,
            temperature: 0.7,
            max_tokens: 256,
        };

        // Use native fetch so we can read the SSE stream incrementally
        const response = await fetch(`${modelServiceUrl}/predict/stream`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        if (!response.ok || !response.body) {
            throw new Error(`Model service responded ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        const collected: string[] = [];
        let tokens_used = 0;
        let buffer = '';

        while (true) {
            const { value, done } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n\n');
            buffer = lines.pop() ?? '';          // keep incomplete trailing chunk

            for (const line of lines) {
                const dataLine = line.replace(/^data: /, '').trim();
                if (!dataLine) continue;

                try {
                    const chunk = JSON.parse(dataLine) as {
                        token: string;
                        done: boolean;
                        tokens_used?: number;
                        error?: string;
                    };

                    if (chunk.error) {
                        this.logger.error('Stream error from model-service: ' + chunk.error);
                        break;
                    }

                    if (chunk.done) {
                        tokens_used = chunk.tokens_used ?? collected.join('').split(/\s+/).length;
                    } else if (chunk.token) {
                        collected.push(chunk.token);
                        onToken(chunk.token);
                    }
                } catch {
                    // ignore malformed lines
                }
            }
        }

        const content = collected.join('').trim() || 'أنا هنا لمساعدتك.';
        return { content, tokens_used };
    }

    /**
     * Fallback synchronous call (used by REST controller).
     */
    async getAIResponse(chatId: string, context: { role: string; content: string }[]) {
        const modelServiceUrl =
            this.configService.get<string>('MODEL_SERVICE_URL') || 'http://localhost:50051/api/v1';

        try {
            const payload = {
                model_id: 'qwen3b-ar',
                context,
                temperature: 0.7,
                max_tokens: 256,
            };

            const response$ = this.httpService.post(`${modelServiceUrl}/predict`, payload);
            const response = await firstValueFrom(response$);

            await this.metricsClient.reportEvent('ai_response_generated', 'system', chatId, {
                tokensUsed: response.data.tokens_used,
                confidence: response.data.confidence_score,
                modelId: payload.model_id,
            });

            return response.data;
        } catch (error) {
            this.logger.error('Error calling Model Service', error);
            return { content: 'عذراً، أواجه صعوبة في الاتصال الآن. حاول مرة أخرى.' };
        }
    }
}

