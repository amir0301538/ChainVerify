import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { Public } from '../common/decorators';
import { assertPhase1EnvHints } from '../config/env.validation';
import { BlockchainService } from '../blockchain/blockchain.service';

@ApiTags('health')
@Public()
@Controller('health')
export class HealthController {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly blockchain: BlockchainService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Service health' })
  async check() {
    const missingEnv = assertPhase1EnvHints();
    const db = await this.database();
    const chain = await this.blockchainCheck();
    return {
      status: 'ok',
      service: 'chainverify-api',
      phase: 4,
      timestamp: new Date().toISOString(),
      mongo: db,
      blockchain: chain,
      missingEnv,
    };
  }

  @Get('database')
  async database() {
    const configured = Boolean(process.env.MONGODB_URI?.trim());
    if (!configured) {
      return { configured: false, ping: 'skipped' as const };
    }
    try {
      const readyState = this.connection.readyState;
      if (readyState !== 1) {
        return {
          configured: true,
          readyState,
          ping: 'error' as const,
          error: 'Mongoose not connected',
        };
      }
      await this.connection.db?.admin().ping();
      return { configured: true, readyState, ping: 'ok' as const };
    } catch (err) {
      return {
        configured: true,
        ping: 'error' as const,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  @Get('blockchain')
  async blockchainCheck() {
    const ping = await this.blockchain.ping();
    const info = this.blockchain.getContractInfo();
    return {
      ...ping,
      contractAddress: info.address,
      configuredChainId: info.chainId,
    };
  }

  @Get('ready')
  async ready() {
    const db = await this.database();
    const chain = await this.blockchainCheck();
    const ready =
      db.ping === 'ok' && chain.ok === true && Boolean(chain.contractAddress);
    return {
      ready,
      database: db,
      blockchain: chain,
    };
  }
}
