import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { MetricsClient } from './metrics.client';
import { ChatSession, ChatSessionSchema } from './schemas/chat.schema';
import { ContextCacheService } from '../redis/context.cache';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: ChatSession.name, schema: ChatSessionSchema }]),
    HttpModule,
    ConfigModule,
  ],
  controllers: [ChatController],
  providers: [ChatService, ChatGateway, MetricsClient, ContextCacheService],
})
export class ChatModule { }

