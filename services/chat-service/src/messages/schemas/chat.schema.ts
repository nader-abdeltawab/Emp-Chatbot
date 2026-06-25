import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ChatSessionDocument = ChatSession & Document;

@Schema()
export class Message {
    @Prop({ required: true, enum: ['user', 'bot', 'assistant'] })
    sender: string;

    @Prop({ required: true })
    content: string;

    @Prop({ default: Date.now })
    timestamp: Date;

    @Prop({ type: Number, required: false })
    confidence?: number;

    @Prop({ type: String, required: false })
    reaction?: string;
}

const MessageSchema = SchemaFactory.createForClass(Message);

@Schema({ timestamps: true })
export class ChatSession {
    @Prop({ required: true, index: true })
    userId: string;

    @Prop({ default: 'New Chat' })
    title: string;

    @Prop({ type: [MessageSchema], default: [] })
    messages: Message[];
}

export const ChatSessionSchema = SchemaFactory.createForClass(ChatSession);
