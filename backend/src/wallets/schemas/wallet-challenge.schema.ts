import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type WalletChallengeDocument = HydratedDocument<WalletChallenge>;

@Schema({ timestamps: true, collection: 'walletChallenges' })
export class WalletChallenge {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  nonce!: string;

  @Prop({ required: true })
  message!: string;

  @Prop({ required: true })
  expiresAt!: Date;

  @Prop({ type: Boolean, default: false })
  used!: boolean;
}


export const WalletChallengeSchema =
  SchemaFactory.createForClass(WalletChallenge);
WalletChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
