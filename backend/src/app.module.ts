import './config/load-env';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { BlockchainModule } from './blockchain/blockchain.module';
import { validateEnv } from './config/env.validation';
import { HealthModule } from './health/health.module';
import { ParticipantsModule } from './participants/participants.module';
import { ProductsModule } from './products/products.module';
import { TransfersModule } from './transfers/transfers.module';
import { UsersModule } from './users/users.module';
import { VerificationModule } from './verification/verification.module';
import { WalletsModule } from './wallets/wallets.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

const mongoUri = process.env.MONGODB_URI?.trim();
const connectOnBoot =
  (process.env.MONGODB_CONNECT_ON_BOOT ?? 'true').toLowerCase() !== 'false';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
      validate: validateEnv,
    }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60_000,
        limit: 120,
      },
    ]),
    ...(mongoUri && connectOnBoot
      ? [
          MongooseModule.forRoot(mongoUri, {
            dbName: process.env.MONGODB_DATABASE || 'chainverify',
            serverSelectionTimeoutMS: 15000,
          }),
        ]
      : []),
    UsersModule,
    AuthModule,
    WalletsModule,
    ParticipantsModule,
    ProductsModule,
    TransfersModule,
    BlockchainModule,
    VerificationModule,
    HealthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
