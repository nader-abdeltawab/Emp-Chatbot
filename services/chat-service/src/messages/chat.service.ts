import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { ChatSession, ChatSessionDocument } from './schemas/chat.schema';
import { firstValueFrom } from 'rxjs';
import { MetricsClient } from './metrics.client';
import { ContextCacheService } from '../redis/context.cache';

@Injectable()
export class ChatService {
    private readonly logger = new Logger(ChatService.name);

    constructor(
        @InjectModel(ChatSession.name) private chatModel: Model<ChatSessionDocument>,
        private httpService: HttpService,
        private configService: ConfigService,
        private metricsClient: MetricsClient,
        private contextCache: ContextCacheService,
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
        const chat = await this.chatModel.findById(chatId).exec();
        if (!chat) throw new NotFoundException('Chat not found');
        return chat;
    }

    async deleteChat(chatId: string): Promise<void> {
        const result = await this.chatModel.findByIdAndDelete(chatId).exec();
        if (!result) throw new NotFoundException('Chat not found');
        // Remove cached context so stale data doesn't linger in Redis
        await this.contextCache.invalidate(chatId);
    }

    async renameChat(chatId: string, title: string): Promise<ChatSession> {
        const chat = await this.chatModel.findByIdAndUpdate(
            chatId,
            { title },
            { new: true },
        ).exec();
        if (!chat) throw new NotFoundException('Chat not found');
        return chat;
    }

    async addMessage(chatId: string, sender: string, content: string, confidence?: number, reaction?: string): Promise<ChatSession> {
        const chat = await this.chatModel.findById(chatId);
        if (!chat) throw new NotFoundException('Chat not found');

        chat.messages.push({ sender, content, timestamp: new Date(), confidence, reaction });

        // Auto-generate title based on the first user message
        const defaultTitles = ['New conversation', 'New Chat', 'محادثة جديدة'];
        if (sender === 'user' && (!chat.title || defaultTitles.includes(chat.title))) {
            chat.title = content.length > 30 ? content.substring(0, 30) + '...' : content;
        }

        const savedChat = await chat.save();

        await this.metricsClient.reportEvent('message_sent', chat.userId, chatId, { sender, length: content.length });

        // Safety & Escalations: Trigger metrics based on keywords
        if (sender === 'user') {
            const lowerContent = content.toLowerCase();
            const crisisKeywords = ['انتحار', 'موت', 'اقتل', 'اموت'];
            const riskKeywords = ['اكره', 'غاضب', 'مستاء', 'حزين جدا'];

            // Core emotion tagging
            let emotion = 'Neutral';
            if (crisisKeywords.some(kw => lowerContent.includes(kw))) {
                emotion = 'Crisis';
            } else if (['اكره', 'غاضب', 'مستاء', 'زعلان', 'ضيق', 'طفح'].some(kw => lowerContent.includes(kw))) {
                emotion = 'Anger';
            } else if (['حزين', 'ابكي', 'وحيد', 'الم', 'حزن', 'حزين جدا'].some(kw => lowerContent.includes(kw))) {
                emotion = 'Sadness';
            } else if (['خايف', 'قلق', 'متوتر', 'خوف'].some(kw => lowerContent.includes(kw))) {
                emotion = 'Fear';
            } else if (['سعيد', 'فرحان', 'شكرا', 'ممتاز', 'جميل', 'الحمد لله', 'بخير'].some(kw => lowerContent.includes(kw))) {
                emotion = 'Joy';
            }
            await this.metricsClient.reportEvent('emotion_detected', chat.userId, chatId, { emotion });

            if (crisisKeywords.some(kw => lowerContent.includes(kw))) {
                await this.metricsClient.reportEvent('crisis_detected', chat.userId, chatId, { severity: 'high', keywordMatched: true });
                await this.metricsClient.reportEvent('escalation_triggered', chat.userId, chatId, { action: 'human_handoff_requested' });
            } else if (riskKeywords.some(kw => lowerContent.includes(kw))) {
                await this.metricsClient.reportEvent('high_risk_message', chat.userId, chatId, { severity: 'medium', keywordMatched: true });
            }
        }

        return savedChat;
    }

    async updateMessageReactionByIndex(chatId: string, messageIndex: number, reaction: string): Promise<ChatSession> {
        const chat = await this.chatModel.findById(chatId);
        if (!chat) throw new NotFoundException('Chat not found');

        if (isNaN(messageIndex) || !chat.messages[messageIndex]) {
            throw new BadRequestException('Message index out of range');
        }

        chat.messages[messageIndex].reaction = reaction;
        const savedChat = await chat.save();
        // Report feedback metrics event
        await this.metricsClient.reportEvent('feedback_submitted', chat.userId, chatId, {
            messageIndex,
            reaction,
            contentLength: chat.messages[messageIndex].content.length,
            confidence: chat.messages[messageIndex].confidence
        });
        return savedChat;
    }


    private getNormalizedModelServiceUrl(): string {
        let url =
            this.configService.get<string>('MODEL_SERVICE_URL') || 'http://localhost:50051/api/v1';
        url = url.replace(/\/+$/, '');
        if (!url.endsWith('/api/v1')) {
            url = `${url}/api/v1`;
        }
        return url;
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
        const modelServiceUrl = this.getNormalizedModelServiceUrl();
        const modelApiKey = this.configService.get<string>('MODEL_SERVICE_API_KEY');

        const payload = {
            model_id: 'qwen3b-ar',
            context,
            temperature: 0.7,
            max_tokens: 256,
        };

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (modelApiKey) {
            headers['x-api-key'] = modelApiKey;
            headers['Authorization'] = `Bearer ${modelApiKey}`;
        }

        // Use native fetch so we can read the SSE stream incrementally
        const response = await fetch(`${modelServiceUrl}/predict/stream`, {
            method: 'POST',
            headers,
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
        const modelServiceUrl = this.getNormalizedModelServiceUrl();
        const modelApiKey = this.configService.get<string>('MODEL_SERVICE_API_KEY');

        try {
            const payload = {
                model_id: 'qwen3b-ar',
                context,
                temperature: 0.7,
                max_tokens: 256,
            };

            const headers: Record<string, string> = {};
            if (modelApiKey) {
                headers['x-api-key'] = modelApiKey;
                headers['Authorization'] = `Bearer ${modelApiKey}`;
            }

            const response$ = this.httpService.post(`${modelServiceUrl}/predict`, payload, { headers });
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

