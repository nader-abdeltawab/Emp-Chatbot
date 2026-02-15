import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
    constructor(private jwtService: JwtService) { }

    async login(loginDto: LoginDto) {
        const payload = { username: loginDto.userId, sub: loginDto.userId, role: loginDto.role };
        return {
            access_token: this.jwtService.sign(payload),
        };
    }
}
