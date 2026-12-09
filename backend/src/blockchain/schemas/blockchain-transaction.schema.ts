import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { BlockchainTxStatus, BlockchainTxType } from '../../common/enums';

export type BlockchainTransactionDocument =
  HydratedDocument<BlockchainTransaction>;

@Schema({ timestamps: true, collection: 'blockchainTransactions' })
export class BlockchainTransaction {
  @Prop({ required: true, unique: true, index: true })
  txHash!: string;

  @Prop({ required: true, type: String, enum: Object.values(BlockchainTxType) })
  type!: BlockchainTxType;

  @Prop({ required: true })
  blockNumber!: number;

  @Prop({ required: true })
  chainId!: number;

  @Prop({ required: true, lowercase: true })
  contractAddress!: string;

  @Prop({ required: true, lowercase: true })
  sender!: string;

  @Prop({
    required: true,
    type: String,
    enum: Object.values(BlockchainTxStatus),
    default: BlockchainTxStatus.CONFIRMED,
  })
  status!: BlockchainTxStatus;

  @Prop({ type: Types.ObjectId, ref: 'Product', default: null })
  productRef!: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Transfer', default: null })
  transferRef!: Types.ObjectId | null;

  @Prop({ type: Object, default: {} })
  eventArgs!: Record<string, unknown>;
}

export const BlockchainTransactionSchema = SchemaFactory.createForClass(
  BlockchainTransaction,
);
BlockchainTransactionSchema.index({ type: 1, createdAt: -1 });
BlockchainTransactionSchema.index({ status: 1, createdAt: -1 });
BlockchainTransactionSchema.index({ sender: 1, createdAt: -1 });

