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
}
