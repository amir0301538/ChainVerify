import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'crypto';
import { getAddress, verifyMessage } from 'ethers';
import { Model } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
import {
  WalletChallenge,
  WalletChallengeDocument,
} from './schemas/wallet-challenge.schema';

@Injectable()
export class WalletsService {
  constructor(
    @InjectModel(WalletChallenge.name)
    private readonly challengeModel: Model<WalletChallengeDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly config: ConfigService,
  ) {}

  async createChallenge(userId: string) {
    const ttl = Number(
      this.config.get<string>('WALLET_CHALLENGE_TTL_SECONDS') || '300',
    );
    const nonce = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + ttl * 1000);
    const message =
      `ChainVerify wallet link\nUser: ${userId}\nNonce: ${nonce}\nExpires: ${expiresAt.toISOString()}`;

    await this.challengeModel.deleteMany({ userId });
    const challenge = await this.challengeModel.create({
      userId,
      nonce,
      message,
      expiresAt,
    });

    return {
      challengeId: String(challenge._id),
      message,
      expiresAt,
      ttlSeconds: ttl,
    };
  }

  async verifyChallenge(
    userId: string,
    walletAddress: string,
    signature: string,
  ) {
    const challenge = await this.challengeModel
      .findOne({ userId, used: { $ne: true } })
      .sort({ createdAt: -1 });
    if (!challenge) throw new NotFoundException('No active wallet challenge');
    if (challenge.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Wallet challenge expired');
    }

    let recovered: string;
    try {
      recovered = verifyMessage(challenge.message, signature);
    } catch {
      throw new BadRequestException('Invalid signature');
    }

    const normalized = getAddress(walletAddress).toLowerCase();
    if (recovered.toLowerCase() !== normalized) {
      throw new BadRequestException('Recovered address does not match wallet');
    }

    // Consume challenge immediately to prevent replay
    const consumed = await this.challengeModel.findOneAndUpdate(
      { _id: challenge._id, used: { $ne: true } },
      { $set: { used: true } },
      { new: true },
    );
    if (!consumed) {
      throw new BadRequestException('Wallet challenge already used');
    }

    const taken = await this.userModel.findOne({
      walletAddress: normalized,
      _id: { $ne: userId },
    });
    if (taken) {
      throw new ConflictException('Wallet already linked to another account');
    }

    const user = await this.userModel.findByIdAndUpdate(
      userId,
      { walletAddress: normalized },
      { new: true },
    );
    if (!user) throw new NotFoundException('User not found');

    await this.challengeModel.deleteMany({ userId });
    return {
      walletAddress: normalized,
      accountStatus: user.accountStatus,
    };
  }
}

