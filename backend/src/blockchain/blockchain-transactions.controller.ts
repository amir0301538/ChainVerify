import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { InjectModel } from '@nestjs/mongoose';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Model } from 'mongoose';
import { Roles } from '../common/decorators';
import {
  BlockchainTxStatus,
  BlockchainTxType,
  ParticipantRole,
} from '../common/enums';
import {
  BlockchainTransaction,
  BlockchainTransactionDocument,
} from './schemas/blockchain-transaction.schema';

class TxListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ enum: BlockchainTxType })
  @IsOptional()
  @IsEnum(BlockchainTxType)
  type?: BlockchainTxType;

  @ApiPropertyOptional({ enum: BlockchainTxStatus })
  @IsOptional()
  @IsEnum(BlockchainTxStatus)
  status?: BlockchainTxStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

@ApiTags('blockchain-transactions')
@ApiBearerAuth()
@Roles(ParticipantRole.ADMIN)
@Controller('blockchain-transactions')
export class BlockchainTransactionsController {
  constructor(
    @InjectModel(BlockchainTransaction.name)
    private readonly txModel: Model<BlockchainTransactionDocument>,
  ) {}

  @Get()
  async list(@Query() query: TxListQueryDto) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const filter: Record<string, unknown> = {};
    if (query.type) filter.type = query.type;
    if (query.status) filter.status = query.status;
    if (query.q?.trim()) {
      const q = query.q.trim();
      filter.$or = [
        { txHash: { $regex: q, $options: 'i' } },
        { sender: { $regex: q, $options: 'i' } },
        { contractAddress: { $regex: q, $options: 'i' } },
      ];
    }

    const [total, items] = await Promise.all([
      this.txModel.countDocuments(filter),
      this.txModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('productRef', 'publicProductId')
        .populate('transferRef', 'publicProductId status')
        .lean()
        .exec(),
    ]);

    return {
      page,
      limit,
      total,
      items: items.map((tx) => ({
        id: String(tx._id),
        txHash: tx.txHash,
        type: tx.type,
        sender: tx.sender,
        contractAddress: tx.contractAddress,
        chainId: tx.chainId,
        blockNumber: tx.blockNumber,
        status: tx.status,
        product: tx.productRef,
        transfer: tx.transferRef,
        eventArgs: tx.eventArgs,
        createdAt: (tx as { createdAt?: Date }).createdAt,
        updatedAt: (tx as { updatedAt?: Date }).updatedAt,
      })),
    };
  }
}
