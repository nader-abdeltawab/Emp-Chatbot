import { IsNotEmpty, IsString, IsOptional, IsObject } from 'class-validator';

export class CreateEventDto {
    @IsString()
    @IsNotEmpty()
    eventType: string;

    @IsString()
    @IsNotEmpty()
    service: string;

    @IsString()
    @IsOptional()
    userId?: string;

    @IsString()
    @IsOptional()
    sessionId?: string;

    @IsObject()
    @IsOptional()
    metadata?: Record<string, any>;
}
