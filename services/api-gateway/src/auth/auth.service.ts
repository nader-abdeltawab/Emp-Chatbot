import { Injectable, ConflictException, UnauthorizedException, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { nanoid } from 'nanoid';
import { LoginDto } from './dto/login.dto';
import { SignupDto } from './dto/signup.dto';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class AuthService {
    constructor(
        @InjectModel(User.name) private userModel: Model<UserDocument>,
        private jwtService: JwtService
    ) { }

    async signup(signupDto: SignupDto) {
        const { email, password, name } = signupDto;

        // Generate unique userId
        const userId = nanoid();

        // Hash password
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        try {
            // Create user
            const user = await this.userModel.create({
                userId,
                email,
                passwordHash,
                name,
                isActive: true,
            });

            // Generate JWT with minimal payload
            const payload = {
                sub: user.userId,
                email: user.email,
            };

            return {
                access_token: this.jwtService.sign(payload),
                user: {
                    userId: user.userId,
                    email: user.email,
                    name: user.name,
                },
            };
        } catch (error) {
            if (error.code === 11000) {
                throw new ConflictException('Email already exists');
            }
            throw new InternalServerErrorException('Failed to create user');
        }
    }

    async validateUser(email: string, password: string): Promise<any> {
        const user = await this.userModel.findOne({ email });

        if (!user) {
            return null;
        }

        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

        if (!isPasswordValid) {
            return null;
        }

        // Return user without password
        return {
            userId: user.userId,
            email: user.email,
            name: user.name,
            isActive: user.isActive,
        };
    }

    async login(loginDto: LoginDto) {
        const { email, password } = loginDto;

        const user = await this.validateUser(email, password);

        if (!user) {
            throw new UnauthorizedException('Invalid credentials');
        }

        if (!user.isActive) {
            throw new UnauthorizedException('User account is inactive');
        }

        // Generate JWT with minimal payload
        const payload = {
            sub: user.userId,
            email: user.email,
        };

        return {
            access_token: this.jwtService.sign(payload),
            user: {
                userId: user.userId,
                email: user.email,
                name: user.name,
            },
        };
    }
}
