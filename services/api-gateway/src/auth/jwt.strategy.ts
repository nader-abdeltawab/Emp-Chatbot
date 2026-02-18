import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(
        private configService: ConfigService,
        @InjectModel(User.name) private userModel: Model<UserDocument>,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: configService.get<string>('JWT_SECRET') || 'dev-secret',
        });
    }

    async validate(payload: any) {
        // Fetch user from database using userId from token
        const user = await this.userModel.findOne({ userId: payload.sub });

        if (!user || !user.isActive) {
            throw new UnauthorizedException();
        }

        // Return user object (excluding password)
        return {
            userId: user.userId,
            email: user.email,
            name: user.name,
        };
    }
}
