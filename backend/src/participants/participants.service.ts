import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { getAddress } from 'ethers';
import { Model } from 'mongoose';
import { BlockchainService } from '../blockchain/blockchain.service';
import {
  AccountStatus,
  BlockchainTxType,
  ON_CHAIN_ROLE,
  ParticipantRole,
} from '../common/enums';
import { User, UserDocument } from '../users/schemas/user.schema';

@Injectable()
export class ParticipantsService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly blockchain: BlockchainService,
  ) {}

  listApplications(status?: AccountStatus) {
    const filter = status ? { accountStatus: status } : {};
    return this.userModel
      .find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .exec();
  }

  async approve(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    if (!user.walletAddress) {
      throw new BadRequestException(
        'Participant must link a verified wallet before approval',
      );
    }
    if (user.accountStatus === AccountStatus.ACTIVE) {
      return user;
    }
    user.accountStatus = AccountStatus.APPROVED_PENDING_CHAIN;
    await user.save();
    const info = this.blockchain.getContractInfo();
    return {
      user: await this.userModel.findById(userId).select('-passwordHash'),
      nextStep: {
        action: 'authorizeParticipant',
        contractAddress: info.address,
        chainId: info.chainId,
        args: {
          participant: getAddress(user.walletAddress),
          role: ON_CHAIN_ROLE[user.role as ParticipantRole],
        },
        note: 'Admin must sign authorizeParticipant via MetaMask; then call confirm-onchain',
      },
    };
  }

  async reject(userId: string, reason?: string) {
    const user = await this.userModel.findByIdAndUpdate(
      userId,
      {
        accountStatus: AccountStatus.REJECTED,
        rejectionReason: reason || 'Rejected by admin',
      },
      { new: true },
    ).select('-passwordHash');
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async confirmOnChain(userId: string, txHash: string, adminWallet: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    if (!user.walletAddress) {
      throw new BadRequestException('User has no wallet');
    }
    if (user.accountStatus !== AccountStatus.APPROVED_PENDING_CHAIN) {
      if (user.accountStatus === AccountStatus.ACTIVE && user.onChainAuthorizeTxHash === txHash) {
        return { idempotent: true, user };
      }
      throw new BadRequestException(
        'User must be APPROVED_PENDING_CHAIN before on-chain confirm',
      );
    }

    const expectedRole = ON_CHAIN_ROLE[user.role as ParticipantRole];
    await this.blockchain.verifyAndRecordTx({
      txHash,
      expectedType: BlockchainTxType.AUTHORIZE_PARTICIPANT,
      expectedEvent: 'ParticipantAuthorized',
      expectedSender: adminWallet,
      matchArgs: (parsed) => {
        const participant = String(parsed.args.participant).toLowerCase();
        const role = Number(parsed.args.role);
        if (participant !== user.walletAddress) {
          throw new BadRequestException('Event participant mismatch');
        }
        if (role !== expectedRole) {
          throw new BadRequestException('Event role mismatch');
        }
      },
    });

    const authorized = await this.blockchain.isAuthorized(user.walletAddress);
    if (!authorized) {
      throw new BadRequestException('On-chain authorization not visible yet');
    }

    user.accountStatus = AccountStatus.ACTIVE;
    user.onChainAuthorizeTxHash = txHash;
    await user.save();
    return {
      idempotent: false,
      user: await this.userModel.findById(userId).select('-passwordHash'),
    };
  }

  getStatus(userId: string) {
    return this.userModel.findById(userId).select('-passwordHash');
  }

  /**
   * Public directory for ACTIVE participants eligible as transfer recipients.
   * Excludes secrets; excludes current user; optional role/search/pagination.
   */
  async directory(params: {
    currentUserId: string;
    role?: ParticipantRole;
    q?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(50, Math.max(1, params.limit || 20));
    const filter: Record<string, unknown> = {
      accountStatus: AccountStatus.ACTIVE,
      walletAddress: { $type: 'string', $ne: null },
      role: { $ne: ParticipantRole.ADMIN },
      _id: { $ne: params.currentUserId },
    };
    if (
      params.role &&
      params.role !== ParticipantRole.ADMIN &&
      Object.values(ParticipantRole).includes(params.role)
    ) {
      filter.role = params.role;
    }
    if (params.q?.trim()) {
      const q = params.q.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { walletAddress: { $regex: q, $options: 'i' } },
      ];
    }

    const [total, rows] = await Promise.all([
      this.userModel.countDocuments(filter),
      this.userModel
        .find(filter)
        .select('name email role accountStatus walletAddress createdAt')
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
    ]);

    return {
      page,
      limit,
      total,
      items: rows.map((r) => ({
        id: String(r._id),
        name: r.name,
        email: r.email,
        role: r.role,
        accountStatus: r.accountStatus,
        walletAddress: r.walletAddress,
        eligible: true,
      })),
    };
  }
}

