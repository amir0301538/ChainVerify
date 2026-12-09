import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { PassportStrategy } from '@nestjs/passport';
import { Model } from 'mongoose';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthUser } from '../common/decorators';
import { ParticipantRole } from '../common/enums';
import { User, UserDocument } from '../users/schemas/user.schema';

interface JwtPayload {
  sub: string;
  email: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') || 'dev-only-insecure',
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.userModel.findById(payload.sub).exec();
    if (!user) throw new UnauthorizedException('User not found');
    return {
      userId: String(user._id),
      email: user.email,
      role: user.role as ParticipantRole,
      accountStatus: user.accountStatus,
      walletAddress: user.walletAddress,
    };
  }
}
