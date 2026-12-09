import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { ProductRegistrationStatus } from '../../common/enums';

export type ProductDocument = HydratedDocument<Product>;

@Schema({ _id: false })
export class ProductMetadataEmbedded {
  @Prop({ required: true })
  productName!: string;

  @Prop({ required: true })
  manufacturer!: string;

  @Prop({ required: true })
  batchNumber!: string;

  @Prop({ required: true })
  manufacturingDate!: string;

  @Prop({ required: true })
  productDescription!: string;
}

@Schema({ timestamps: true, collection: 'products' })
export class Product {
  @Prop({ required: true, unique: true, index: true })
  publicProductId!: string;

  @Prop({ required: true, unique: true, index: true })
  onChainProductId!: string;

  @Prop({ type: ProductMetadataEmbedded, required: true })
  metadata!: ProductMetadataEmbedded;

  @Prop({ required: true })
  metadataHash!: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  manufacturerUserId!: Types.ObjectId;

  @Prop({ required: true, lowercase: true })
  manufacturerWallet!: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  currentOwnerUserId!: Types.ObjectId;

  @Prop({ required: true, lowercase: true })
  currentOwnerWallet!: string;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  pendingOwnerUserId!: Types.ObjectId | null;

  @Prop({ type: String, default: null, lowercase: true })
  pendingOwnerWallet!: string | null;

  @Prop({
    required: true,
    type: String,
    enum: Object.values(ProductRegistrationStatus),
    default: ProductRegistrationStatus.PENDING_BLOCKCHAIN,
  })
  registrationStatus!: ProductRegistrationStatus;

  @Prop({ type: String, default: null })
  registrationTxHash!: string | null;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
