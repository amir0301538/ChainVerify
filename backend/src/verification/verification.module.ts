import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  VerificationLog,
  VerificationLogSchema,
} from './schemas/verification-log.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: VerificationLog.name, schema: VerificationLogSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class VerificationModule {}
