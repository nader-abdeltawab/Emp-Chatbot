import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateChatDto {
    @IsString()
    @IsNotEmpty()
    userId: string;

    @IsString()
    @IsOptional()
    title?: string;
}
