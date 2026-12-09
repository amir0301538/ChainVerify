import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { AccountStatus, ParticipantRole } from '../../common/enums';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true })
  passwordHash!: string;

  @Prop({ required: true, type: String, enum: Object.values(ParticipantRole) })
  requestedRole!: ParticipantRole;

  @Prop({ required: true, type: String, enum: Object.values(ParticipantRole) })
  role!: ParticipantRole;

  @Prop({
    required: true,
    type: String,
    enum: Object.values(AccountStatus),
    default: AccountStatus.PENDING_APPROVAL,
  })
  accountStatus!: AccountStatus;

  @Prop({ type: String, default: null, lowercase: true })
  walletAddress!: string | null;

  @Prop({ type: String, default: null })
  rejectionReason!: string | null;

  @Prop({ type: String, default: null })
  onChainAuthorizeTxHash!: string | null;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index(
  { walletAddress: 1 },
  {
    unique: true,
    partialFilterExpression: { walletAddress: { $type: 'string' } },
  },
);
