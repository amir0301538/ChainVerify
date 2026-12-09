import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BlockchainTransactionsController } from './blockchain-transactions.controller';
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
  controllers: [BlockchainTransactionsController],
  providers: [BlockchainService],
  exports: [BlockchainService, MongooseModule],
})
export class BlockchainModule {}

