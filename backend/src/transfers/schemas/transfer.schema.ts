import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { TransferStatus } from '../../common/enums';

export type TransferDocument = HydratedDocument<Transfer>;

@Schema({ timestamps: true, collection: 'transfers' })
export class Transfer {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true, index: true })
  productId!: Types.ObjectId;

  @Prop({ required: true, index: true })
  publicProductId!: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  senderUserId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  recipientUserId!: Types.ObjectId;

  @Prop({ required: true, lowercase: true })
  senderWallet!: string;

  @Prop({ required: true, lowercase: true })
  recipientWallet!: string;

  @Prop({
    required: true,
    type: String,
    enum: Object.values(TransferStatus),
    default: TransferStatus.PENDING_BLOCKCHAIN,
  })
  status!: TransferStatus;

  @Prop({ type: String, default: null, unique: true, sparse: true })
  initiationTxHash!: string | null;

  @Prop({ type: String, default: null, unique: true, sparse: true })
  receiptTxHash!: string | null;
}

export const TransferSchema = SchemaFactory.createForClass(Transfer);
