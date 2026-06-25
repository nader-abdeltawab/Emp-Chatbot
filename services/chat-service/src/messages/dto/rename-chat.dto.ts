import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class RenameChatDto {
    @IsString()
    @IsNotEmpty({ message: 'Chat title cannot be empty' })
    @MaxLength(30, { message: 'Chat title cannot exceed 100 characters' })
    title: string;
}
