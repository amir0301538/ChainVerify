import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BlockchainService } from './blockchain.service';
import {
  BlockchainTransaction,
  BlockchainTransactionSchema,
} from './schemas/blockchain-transaction.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: BlockchainTransaction.name,
        schema: BlockchainTransactionSchema,
      },
    ]),
  ],
  providers: [BlockchainService],
  exports: [BlockchainService, MongooseModule],
})
export class BlockchainModule {}
