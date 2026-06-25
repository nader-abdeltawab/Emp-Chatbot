import { IsNotEmpty, IsString } from 'class-validator';

export class SendMessageDto {
    @IsString()
    @IsNotEmpty()
    userId: string;

    @IsString()
    @IsNotEmpty()
    sessionId: string;

    @IsString()
    @IsNotEmpty()
    message: string;
}
