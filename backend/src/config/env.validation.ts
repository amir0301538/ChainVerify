import { plainToInstance } from 'class-transformer';
import { IsOptional, IsString, validateSync } from 'class-validator';

export class EnvironmentVariables {
  @IsOptional() @IsString() NODE_ENV?: string;
  @IsOptional() @IsString() PORT?: string;
  @IsOptional() @IsString() MONGODB_URI?: string;
  @IsOptional() @IsString() MONGODB_DATABASE?: string;
  @IsOptional() @IsString() MONGODB_CONNECT_ON_BOOT?: string;
  @IsOptional() @IsString() JWT_SECRET?: string;
  @IsOptional() @IsString() JWT_EXPIRES_IN?: string;
  @IsOptional() @IsString() BLOCKCHAIN_RPC_URL?: string;
  @IsOptional() @IsString() BLOCKCHAIN_CHAIN_ID?: string;
  @IsOptional() @IsString() BLOCKCHAIN_CONTRACT_ADDRESS?: string;
  @IsOptional() @IsString() BLOCKCHAIN_DEPLOYMENT_BLOCK?: string;
  @IsOptional() @IsString() BLOCKCHAIN_ADMIN_ADDRESS?: string;
  @IsOptional() @IsString() CORS_ORIGINS?: string;
  @IsOptional() @IsString() FRONTEND_URL?: string;
  @IsOptional() @IsString() WALLET_CHALLENGE_TTL_SECONDS?: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(errors.toString());
  }
  return validated;
}

export function assertPhase1EnvHints(): string[] {
  const missing: string[] = [];
  const keys = [
    'MONGODB_URI',
    'MONGODB_DATABASE',
    'JWT_SECRET',
    'BLOCKCHAIN_RPC_URL',
    'BLOCKCHAIN_CHAIN_ID',
    'BLOCKCHAIN_CONTRACT_ADDRESS',
    'CORS_ORIGINS',
  ] as const;
  for (const key of keys) {
    if (!process.env[key] || !String(process.env[key]).trim()) {
      missing.push(key);
    }
  }
  return missing;
}
