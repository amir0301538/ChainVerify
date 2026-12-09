import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { AccountStatus, ParticipantRole } from '../common/enums';
import { User, UserDocument } from '../users/schemas/user.schema';
import { LoginDto, RegisterDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    if (dto.requestedRole === ParticipantRole.ADMIN) {
      throw new BadRequestException('Cannot self-register as ADMIN');
    }
    const existing = await this.userModel.findOne({ email: dto.email.toLowerCase() });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.userModel.create({
      name: dto.name.trim(),
      email: dto.email.toLowerCase().trim(),
      passwordHash,
      requestedRole: dto.requestedRole,
      role: dto.requestedRole,
      accountStatus: AccountStatus.PENDING_APPROVAL,
      walletAddress: null,
    });

    return this.tokenResponse(user);
  }

  async login(dto: LoginDto) {
    const user = await this.userModel.findOne({
      email: dto.email.toLowerCase().trim(),
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    return this.tokenResponse(user);
  }

  async profile(userId: string) {
    const user = await this.userModel.findById(userId).select('-passwordHash');
    if (!user) throw new UnauthorizedException('User not found');
    return user;
  }

  private tokenResponse(user: UserDocument) {
    const accessToken = this.jwtService.sign({
      sub: String(user._id),
      email: user.email,
    });
    return {
      accessToken,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        requestedRole: user.requestedRole,
        accountStatus: user.accountStatus,
        walletAddress: user.walletAddress,
      },
    };
  }
}
