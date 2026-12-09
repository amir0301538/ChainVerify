import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BlockchainService } from '../blockchain/blockchain.service';
import { AuthUser } from '../common/decorators';
import {
  AccountStatus,
  BlockchainTxType,
  ProductRegistrationStatus,
  TransferStatus,
} from '../common/enums';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Transfer, TransferDocument } from './schemas/transfer.schema';

@Injectable()
export class TransfersService {
  constructor(
    @InjectModel(Transfer.name)
    private readonly transferModel: Model<TransferDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly blockchain: BlockchainService,
  ) {}

  async initiate(user: AuthUser, publicProductId: string, recipientUserId: string) {
    if (user.accountStatus !== AccountStatus.ACTIVE || !user.walletAddress) {
      throw new ForbiddenException('Active participant with wallet required');
    }
    const product = await this.productModel.findOne({ publicProductId });
    if (!product) throw new NotFoundException('Product not found');
    if (product.registrationStatus !== ProductRegistrationStatus.REGISTERED) {
      throw new BadRequestException('Product is not registered on-chain');
    }
    if (String(product.currentOwnerUserId) !== user.userId) {
      throw new ForbiddenException('Only current owner can transfer');
    }
    if (product.pendingOwnerUserId) {
      throw new BadRequestException('A transfer is already pending');
    }

    const recipient = await this.userModel.findById(recipientUserId);
    if (!recipient || !recipient.walletAddress) {
      throw new BadRequestException('Recipient must exist with linked wallet');
    }
    if (recipient.accountStatus !== AccountStatus.ACTIVE) {
      throw new BadRequestException('Recipient must be ACTIVE');
    }
    if (String(recipient._id) === user.userId) {
      throw new BadRequestException('Cannot transfer to yourself');
    }
    if (recipient.role === 'ADMIN') {
      throw new BadRequestException('ADMIN cannot be a transfer recipient');
    }
    if (recipient.walletAddress === user.walletAddress) {
      throw new BadRequestException('Cannot transfer to yourself');
    }
    // Enforce on-chain authorization visibility when RPC is available
    try {
      const authorized = await this.blockchain.isAuthorized(
        recipient.walletAddress,
      );
      if (!authorized) {
        throw new BadRequestException(
          'Recipient wallet is not authorized on-chain',
        );
      }
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      // If chain is down, fail closed for transfers
      throw new BadRequestException(
        'Unable to verify recipient on-chain authorization',
      );
    }


    const transfer = await this.transferModel.create({
      productId: product._id,
      publicProductId,
      senderUserId: user.userId,
      recipientUserId: recipient._id,
      senderWallet: user.walletAddress,
      recipientWallet: recipient.walletAddress,
      status: TransferStatus.PENDING_BLOCKCHAIN,
    });

    const info = this.blockchain.getContractInfo();
    return {
      transfer,
      blockchain: {
        action: 'transferProduct',
        contractAddress: info.address,
        chainId: info.chainId,
        args: {
          productId: product.onChainProductId,
          newOwner: recipient.walletAddress,
        },
      },
    };
  }

  async confirmInitiation(user: AuthUser, transferId: string, txHash: string) {
    const transfer = await this.transferModel.findById(transferId);
    if (!transfer) throw new NotFoundException('Transfer not found');
    if (String(transfer.senderUserId) !== user.userId) {
      throw new ForbiddenException('Only sender can confirm initiation');
    }
    if (
      transfer.status === TransferStatus.AWAITING_RECEIPT &&
      transfer.initiationTxHash === txHash
    ) {
      return { idempotent: true, transfer };
    }

    const product = await this.productModel.findById(transfer.productId);
    if (!product) throw new NotFoundException('Product missing');

    await this.blockchain.verifyAndRecordTx({
      txHash,
      expectedType: BlockchainTxType.TRANSFER_INITIATE,
      expectedEvent: 'ProductTransferInitiated',
      expectedSender: transfer.senderWallet,
      productRef: String(product._id),
      transferRef: String(transfer._id),
      matchArgs: (parsed) => {
        if (String(parsed.args.productId) !== product.onChainProductId) {
          throw new BadRequestException('productId mismatch');
        }
        if (String(parsed.args.from).toLowerCase() !== transfer.senderWallet) {
          throw new BadRequestException('from mismatch');
        }
        if (String(parsed.args.to).toLowerCase() !== transfer.recipientWallet) {
          throw new BadRequestException('to mismatch');
        }
      },
    });

    transfer.status = TransferStatus.AWAITING_RECEIPT;
    transfer.initiationTxHash = txHash;
    await transfer.save();

    product.pendingOwnerUserId = transfer.recipientUserId;
    product.pendingOwnerWallet = transfer.recipientWallet;
    await product.save();

    const info = this.blockchain.getContractInfo();
    return {
      idempotent: false,
      transfer,
      receiveBlockchain: {
        action: 'receiveProduct',
        contractAddress: info.address,
        chainId: info.chainId,
        args: { productId: product.onChainProductId },
      },
    };
  }

  async confirmReceipt(user: AuthUser, transferId: string, txHash: string) {
    const transfer = await this.transferModel.findById(transferId);
    if (!transfer) throw new NotFoundException('Transfer not found');
    if (String(transfer.recipientUserId) !== user.userId) {
      throw new ForbiddenException('Only recipient can confirm receipt');
    }
    if (
      transfer.status === TransferStatus.COMPLETED &&
      transfer.receiptTxHash === txHash
    ) {
      return { idempotent: true, transfer };
    }
    if (transfer.status !== TransferStatus.AWAITING_RECEIPT) {
      throw new BadRequestException('Transfer is not awaiting receipt');
    }

    const product = await this.productModel.findById(transfer.productId);
    if (!product) throw new NotFoundException('Product missing');

    await this.blockchain.verifyAndRecordTx({
      txHash,
      expectedType: BlockchainTxType.TRANSFER_RECEIVE,
      expectedEvent: 'ProductReceived',
      expectedSender: transfer.recipientWallet,
      productRef: String(product._id),
      transferRef: String(transfer._id),
      matchArgs: (parsed) => {
        if (String(parsed.args.productId) !== product.onChainProductId) {
          throw new BadRequestException('productId mismatch');
        }
        if (String(parsed.args.to).toLowerCase() !== transfer.recipientWallet) {
          throw new BadRequestException('recipient mismatch');
        }
      },
    });

    const onChain = await this.blockchain.getProductOnChain(
      product.onChainProductId,
    );
    if (onChain.currentOwner !== transfer.recipientWallet) {
      throw new BadRequestException('On-chain owner not updated');
    }

    transfer.status = TransferStatus.COMPLETED;
    transfer.receiptTxHash = txHash;
    await transfer.save();

    product.currentOwnerUserId = transfer.recipientUserId;
    product.currentOwnerWallet = transfer.recipientWallet;
    product.pendingOwnerUserId = null;
    product.pendingOwnerWallet = null;
    await product.save();

    return { idempotent: false, transfer, product };
  }

  listForProduct(publicProductId: string) {
    return this.transferModel
      .find({ publicProductId })
      .sort({ createdAt: -1 })
      .exec();
  }
}
