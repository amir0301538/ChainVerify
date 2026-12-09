import { plainToInstance } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  validateSync,
} from 'class-validator';

export class EnvironmentVariables {
  @IsOptional()
  @IsString()
  NODE_ENV?: string;

  @IsOptional()
  @IsString()
  PORT?: string;

  /** Required for live MongoDB; optional during Phase 1 scaffold without Atlas. */
  @IsOptional()
  @IsString()
  MONGODB_URI?: string;

  @IsOptional()
  @IsString()
  MONGODB_DATABASE?: string;

  @IsOptional()
  @IsString()
  JWT_SECRET?: string;

  @IsOptional()
  @IsString()
  BLOCKCHAIN_RPC_URL?: string;

  @IsOptional()
  @IsString()
  BLOCKCHAIN_CHAIN_ID?: string;

  @IsOptional()
  @IsString()
  CORS_ORIGINS?: string;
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

/** Soft check used by health — does not fail boot if Atlas is missing. */
export function assertPhase1EnvHints(): string[] {
  const missing: string[] = [];
  const keys = [
    'MONGODB_URI',
    'MONGODB_DATABASE',
    'JWT_SECRET',
    'BLOCKCHAIN_RPC_URL',
    'BLOCKCHAIN_CHAIN_ID',
    'CORS_ORIGINS',
  ] as const;
  for (const key of keys) {
    if (!process.env[key] || !String(process.env[key]).trim()) {
      missing.push(key);
    }
  }
  return missing;
}

export function requireNonEmpty(name: string, value: string | undefined): string {
  if (!value || !value.trim()) {
    throw new Error(`${name} is required`);
  }
  return value;
}

// Keep IsNotEmpty imported for future strict mode (Phase 2+)
void IsNotEmpty;
