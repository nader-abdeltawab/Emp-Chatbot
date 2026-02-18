import { IsNotEmpty, IsString, IsObject, IsOptional } from 'class-validator';

export class UpdateHealthDto {
    @IsString()
    @IsNotEmpty()
    service: string;

    @IsString()
    @IsNotEmpty()
    status: string;

    @IsObject()
    @IsOptional()
    metadata?: Record<string, any>;
}
