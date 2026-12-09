import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import * as dns from 'dns';
import { MongoClient } from 'mongodb';
import { assertPhase1EnvHints } from '../config/env.validation';

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // ignore
}


@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Service health and Mongo readiness' })
  async check() {
    const missingEnv = assertPhase1EnvHints();
    const uri = process.env.MONGODB_URI?.trim();
    let mongo: {
      configured: boolean;
      ping: 'ok' | 'skipped' | 'error';
      error?: string;
    } = {
      configured: Boolean(uri),
      ping: 'skipped',
    };

    if (uri) {
      const client = new MongoClient(uri, { serverSelectionTimeoutMS: 2500 });

      try {
        await client.connect();
        await client.db().admin().ping();
        mongo = { configured: true, ping: 'ok' };
      } catch (err) {
        mongo = {
          configured: true,
          ping: 'error',
          error: err instanceof Error ? err.message : String(err),
        };
      } finally {
        await client.close().catch(() => undefined);
      }
    }

    return {
      status: 'ok',
      service: 'chainverify-api',
      phase: 1,
      timestamp: new Date().toISOString(),
      mongo,
      missingEnv,
    };
  }
}
