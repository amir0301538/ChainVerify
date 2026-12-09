import './config/load-env';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { validateEnv } from './config/env.validation';
import { HealthModule } from './health/health.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

/**
 * Phase 1: only attach Mongoose when explicitly requested AND URI is set.
 * Default boot stays up for health/Swagger even if Atlas TLS/DNS/IP allowlist fails.
 * Set MONGODB_CONNECT_ON_BOOT=true after Atlas Network Access + credentials work.
 */
const mongoUri = process.env.MONGODB_URI?.trim();
const connectOnBoot = (process.env.MONGODB_CONNECT_ON_BOOT ?? '').toLowerCase() === 'true';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
      validate: validateEnv,
    }),
    ...(mongoUri && connectOnBoot
      ? [
          MongooseModule.forRoot(mongoUri, {
            dbName: process.env.MONGODB_DATABASE || 'chainverify',
            serverSelectionTimeoutMS: 10000,
          }),
        ]
      : []),
    HealthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
