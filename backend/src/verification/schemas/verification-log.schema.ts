import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { VerificationResult } from '../../common/enums';

export type VerificationLogDocument = HydratedDocument<VerificationLog>;

@Schema({ timestamps: true, collection: 'verificationLogs' })
export class VerificationLog {
  @Prop({ required: true, index: true })
  publicProductId!: string;

  @Prop({
    required: true,
    type: String,
    enum: Object.values(VerificationResult),
  })
  result!: VerificationResult;

  @Prop({ required: true })
  verifiedAt!: Date;

  @Prop({ type: String, default: null })
  onChainMetadataHash!: string | null;

  @Prop({ type: String, default: null })
  storedMetadataHash!: string | null;

  @Prop({ type: String, default: null, lowercase: true })
  currentOwnerWallet!: string | null;

  @Prop({ type: Object, default: {} })
  details!: Record<string, unknown>;
}

export const VerificationLogSchema =
  SchemaFactory.createForClass(VerificationLog);
