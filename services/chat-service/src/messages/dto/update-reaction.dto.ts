import { IsNotEmpty, IsString } from 'class-validator';

export class UpdateReactionDto {
    @IsString()
    @IsNotEmpty()
    reaction: string;
}
