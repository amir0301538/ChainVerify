import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  hashProductMetadata,
  metadataHashToBytes32,
} from '@chainverify/shared';
import { randomBytes } from 'crypto';
import { Model } from 'mongoose';
import { BlockchainService } from '../blockchain/blockchain.service';
import { AuthUser } from '../common/decorators';
import {
  AccountStatus,
  BlockchainTxType,
  ParticipantRole,
  ProductRegistrationStatus,
  VerificationResult,
} from '../common/enums';
import { User, UserDocument } from '../users/schemas/user.schema';
import {
  VerificationLog,
  VerificationLogDocument,
} from '../verification/schemas/verification-log.schema';
import { ConfirmRegistrationDto, CreateProductDto } from './dto/product.dto';
import { Product, ProductDocument } from './schemas/product.schema';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(VerificationLog.name)
    private readonly verificationLogModel: Model<VerificationLogDocument>,
    private readonly blockchain: BlockchainService,
  ) {}

  async create(user: AuthUser, dto: CreateProductDto) {
    if (user.role !== ParticipantRole.MANUFACTURER) {
      throw new ForbiddenException('Only manufacturers can register products');
    }
    if (user.accountStatus !== AccountStatus.ACTIVE || !user.walletAddress) {
      throw new ForbiddenException('Active manufacturer with wallet required');
    }

    const publicProductId = `CV-${Date.now()}-${randomBytes(3).toString('hex')}`;
    const metadataHash = hashProductMetadata({
      productId: publicProductId,
      productName: dto.productName,
      manufacturer: dto.manufacturer,
      batchNumber: dto.batchNumber,
      manufacturingDate: dto.manufacturingDate,
      productDescription: dto.productDescription,
    });
    const metadataHashBytes32 = metadataHashToBytes32(metadataHash);
    const onChainProductId =
      this.blockchain.deriveOnChainProductId(publicProductId);

    const product = await this.productModel.create({
      publicProductId,
      onChainProductId,
      metadata: {
        productName: dto.productName.trim(),
        manufacturer: dto.manufacturer.trim(),
        batchNumber: dto.batchNumber.trim(),
        manufacturingDate: dto.manufacturingDate.trim().slice(0, 10),
        productDescription: dto.productDescription.trim(),
      },
      metadataHash: metadataHashBytes32,
      manufacturerUserId: user.userId,
      manufacturerWallet: user.walletAddress,
      currentOwnerUserId: user.userId,
      currentOwnerWallet: user.walletAddress,
      pendingOwnerUserId: null,
      pendingOwnerWallet: null,
      registrationStatus: ProductRegistrationStatus.PENDING_BLOCKCHAIN,
      registrationTxHash: null,
    });

    const info = this.blockchain.getContractInfo();
    return {
      product,
      blockchain: {
        action: 'registerProduct',
        contractAddress: info.address,
        chainId: info.chainId,
        args: {
          productId: onChainProductId,
          metadataHash: metadataHashBytes32,
        },
        abiFragment: 'registerProduct(bytes32,bytes32)',
      },
    };
  }

  async confirmRegistration(
    user: AuthUser,
    publicProductId: string,
    dto: ConfirmRegistrationDto,
  ) {
    const product = await this.productModel.findOne({ publicProductId });
    if (!product) throw new NotFoundException('Product not found');
    if (String(product.manufacturerUserId) !== user.userId) {
      throw new ForbiddenException('Only manufacturer can confirm registration');
    }

    if (
      product.registrationStatus === ProductRegistrationStatus.REGISTERED &&
      product.registrationTxHash === dto.txHash
    ) {
      return { idempotent: true, product };
    }

    await this.blockchain.verifyAndRecordTx({
      txHash: dto.txHash,
      expectedType: BlockchainTxType.REGISTER_PRODUCT,
      expectedEvent: 'ProductRegistered',
      expectedSender: product.manufacturerWallet,
      productRef: String(product._id),
      matchArgs: (parsed) => {
        if (String(parsed.args.productId) !== product.onChainProductId) {
          throw new BadRequestException('Event productId mismatch');
        }
        if (
          String(parsed.args.metadataHash).toLowerCase() !==
          product.metadataHash.toLowerCase()
        ) {
          throw new BadRequestException('Event metadataHash mismatch');
        }
        if (
          String(parsed.args.manufacturer).toLowerCase() !==
          product.manufacturerWallet
        ) {
          throw new BadRequestException('Event manufacturer mismatch');
        }
      },
    });

    const onChain = await this.blockchain.getProductOnChain(
      product.onChainProductId,
    );
    if (!onChain.exists) {
      throw new BadRequestException('Product not found on-chain after tx');
    }
    if (onChain.metadataHash.toLowerCase() !== product.metadataHash.toLowerCase()) {
      throw new BadRequestException('On-chain metadata hash mismatch');
    }

    product.registrationStatus = ProductRegistrationStatus.REGISTERED;
    product.registrationTxHash = dto.txHash;
    await product.save();
    return { idempotent: false, product };
  }

  list(user?: AuthUser) {
    if (!user) {
      return this.productModel
        .find({ registrationStatus: ProductRegistrationStatus.REGISTERED })
        .select('-__v')
        .sort({ createdAt: -1 });
    }
    return this.productModel.find().sort({ createdAt: -1 });
  }

  async getOne(publicProductId: string) {
    const product = await this.productModel.findOne({ publicProductId });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async history(publicProductId: string) {
    const product = await this.getOne(publicProductId);
    const events = await this.blockchain.queryProductHistory(
      product.onChainProductId,
    );
    return {
      publicProductId,
      onChainProductId: product.onChainProductId,
      registrationStatus: product.registrationStatus,
      timeline: events,
    };
  }

  async verify(publicProductId: string) {
    const product = await this.productModel.findOne({ publicProductId });
    if (!product) {
      await this.logVerification(publicProductId, VerificationResult.NOT_FOUND);
      return { result: VerificationResult.NOT_FOUND, publicProductId };
    }

    if (product.registrationStatus !== ProductRegistrationStatus.REGISTERED) {
      await this.logVerification(
        publicProductId,
        VerificationResult.NOT_REGISTERED,
        product,
      );
      return {
        result: VerificationResult.NOT_REGISTERED,
        publicProductId,
        registrationStatus: product.registrationStatus,
      };
    }

    let onChain;
    try {
      onChain = await this.blockchain.getProductOnChain(product.onChainProductId);
    } catch {
      await this.logVerification(
        publicProductId,
        VerificationResult.BLOCKCHAIN_UNAVAILABLE,
        product,
      );
      return {
        result: VerificationResult.BLOCKCHAIN_UNAVAILABLE,
        publicProductId,
      };
    }

    if (!onChain.exists) {
      await this.logVerification(
        publicProductId,
        VerificationResult.NOT_REGISTERED,
        product,
        onChain,
      );
      return { result: VerificationResult.NOT_REGISTERED, publicProductId };
    }

    if (
      onChain.metadataHash.toLowerCase() !== product.metadataHash.toLowerCase()
    ) {
      await this.logVerification(
        publicProductId,
        VerificationResult.HASH_MISMATCH,
        product,
        onChain,
      );
      return {
        result: VerificationResult.HASH_MISMATCH,
        publicProductId,
        storedMetadataHash: product.metadataHash,
        onChainMetadataHash: onChain.metadataHash,
      };
    }

    const history = await this.blockchain.queryProductHistory(
      product.onChainProductId,
    );
    await this.logVerification(
      publicProductId,
      VerificationResult.AUTHENTIC,
      product,
      onChain,
    );
    return {
      result: VerificationResult.AUTHENTIC,
      publicProductId,
      metadata: product.metadata,
      metadataHash: product.metadataHash,
      currentOwnerWallet: onChain.currentOwner,
      manufacturerWallet: onChain.manufacturer,
      history,
    };
  }

  private async logVerification(
    publicProductId: string,
    result: VerificationResult,
    product?: ProductDocument | null,
    onChain?: { metadataHash?: string; currentOwner?: string } | null,
  ) {
    await this.verificationLogModel.create({
      publicProductId,
      result,
      verifiedAt: new Date(),
      onChainMetadataHash: onChain?.metadataHash ?? null,
      storedMetadataHash: product?.metadataHash ?? null,
      currentOwnerWallet: onChain?.currentOwner ?? product?.currentOwnerWallet ?? null,
      details: {},
    });
  }
}
