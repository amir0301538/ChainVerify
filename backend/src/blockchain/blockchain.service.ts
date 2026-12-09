import {
  BadRequestException,
  Injectable,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import {
  Contract,
  Interface,
  InterfaceAbi,
  JsonRpcProvider,
  LogDescription,
  TransactionReceipt,
  getAddress,
  id as ethersId,
  zeroPadValue,
} from 'ethers';

import * as fs from 'fs';
import { Model } from 'mongoose';
import * as path from 'path';
import {
  BlockchainTxStatus,
  BlockchainTxType,
} from '../common/enums';
import {
  BlockchainTransaction,
  BlockchainTransactionDocument,
} from './schemas/blockchain-transaction.schema';

@Injectable()
export class BlockchainService implements OnModuleInit {
  private provider!: JsonRpcProvider;
  private contract!: Contract;
  private iface!: Interface;
  private contractAddress!: string;
  private chainId!: number;
  private deploymentBlock = 0;

  constructor(
    private readonly config: ConfigService,
    @InjectModel(BlockchainTransaction.name)
    private readonly txModel: Model<BlockchainTransactionDocument>,
  ) {}

  onModuleInit() {
    this.reloadConfig();
  }

  private resolveAbiDir(): string {
    const candidates = [
      path.join(__dirname, 'abi'),
      path.join(process.cwd(), 'src', 'blockchain', 'abi'),
      path.join(process.cwd(), 'backend', 'src', 'blockchain', 'abi'),
      path.join(__dirname, '..', '..', 'src', 'blockchain', 'abi'),
    ];
    for (const dir of candidates) {
      if (fs.existsSync(path.join(dir, 'SupplyChain.json'))) return dir;
    }
    throw new Error(
      `SupplyChain ABI not found. Looked in: ${candidates.join(', ')}`,
    );
  }

  reloadConfig() {
    const rpc =
      this.config.get<string>('BLOCKCHAIN_RPC_URL') || 'http://127.0.0.1:8545';
    this.chainId = Number(
      this.config.get<string>('BLOCKCHAIN_CHAIN_ID') || '31337',
    );
    this.provider = new JsonRpcProvider(rpc, this.chainId);

    const abiDir = this.resolveAbiDir();
    const abiPath = path.join(abiDir, 'SupplyChain.json');
    const deployPath = path.join(abiDir, 'deployment.json');
    const abiJson = JSON.parse(fs.readFileSync(abiPath, 'utf8')) as {
      abi: InterfaceAbi;
    };

    let address =
      this.config.get<string>('BLOCKCHAIN_CONTRACT_ADDRESS')?.trim() || '';
    if ((!address || address.includes('<')) && fs.existsSync(deployPath)) {
      const dep = JSON.parse(fs.readFileSync(deployPath, 'utf8')) as {
        address: string;
        deploymentBlock?: number;
      };
      address = dep.address;
      this.deploymentBlock = dep.deploymentBlock ?? 0;
    }
    const blockEnv = this.config.get<string>('BLOCKCHAIN_DEPLOYMENT_BLOCK');
    if (blockEnv) this.deploymentBlock = Number(blockEnv);

    this.contractAddress = getAddress(address);
    this.iface = new Interface(abiJson.abi);
    this.contract = new Contract(this.contractAddress, abiJson.abi, this.provider);
  }

  getContractInfo() {
    const abiPath = path.join(this.resolveAbiDir(), 'SupplyChain.json');
    return {
      address: this.contractAddress,
      chainId: this.chainId,
      rpcUrl: this.config.get<string>('BLOCKCHAIN_RPC_URL'),
      deploymentBlock: this.deploymentBlock,
      abi: JSON.parse(fs.readFileSync(abiPath, 'utf8')).abi,
    };
  }

  deriveOnChainProductId(publicProductId: string): string {
    return ethersId(publicProductId.trim());
  }

  async ping(): Promise<{ ok: boolean; chainId?: number; error?: string }> {
    try {
      const network = await this.provider.getNetwork();
      return { ok: true, chainId: Number(network.chainId) };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  async getProductOnChain(onChainProductId: string) {
    try {
      const p = await this.contract.getProduct(onChainProductId);
      return {
        productId: p.id as string,
        metadataHash: p.metadataHash as string,
        manufacturer: (p.manufacturer as string).toLowerCase(),
        currentOwner: (p.currentOwner as string).toLowerCase(),
        pendingOwner: (p.pendingOwner as string).toLowerCase(),
        exists: Boolean(p.exists),
        registeredAt: Number(p.registeredAt),
      };
    } catch (err) {
      throw new ServiceUnavailableException(
        `Blockchain unavailable: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async isAuthorized(address: string): Promise<boolean> {
    return Boolean(await this.contract.isParticipantAuthorized(getAddress(address)));
  }

  async verifyAndRecordTx(params: {
    txHash: string;
    expectedType: BlockchainTxType;
    expectedEvent: string;
    expectedSender: string;
    matchArgs?: (parsed: LogDescription) => void;
    productRef?: string | null;
    transferRef?: string | null;
  }) {
    const existing = await this.txModel.findOne({ txHash: params.txHash });
    if (existing && existing.status === BlockchainTxStatus.CONFIRMED) {
      return { idempotent: true, record: existing };
    }

    const receipt = await this.provider.getTransactionReceipt(params.txHash);
    if (!receipt) {
      throw new BadRequestException('Transaction receipt not found');
    }
    if (receipt.status !== 1) {
      throw new BadRequestException('Transaction failed on-chain');
    }

    const tx = await this.provider.getTransaction(params.txHash);
    if (!tx) throw new BadRequestException('Transaction not found');

    const network = await this.provider.getNetwork();
    if (Number(network.chainId) !== this.chainId) {
      throw new BadRequestException(
        `Unexpected chain ID ${network.chainId}, expected ${this.chainId}`,
      );
    }

    if (getAddress(tx.from) !== getAddress(params.expectedSender)) {
      throw new BadRequestException('Transaction sender mismatch');
    }

    if (getAddress(receipt.to || ethersZero()) !== this.contractAddress) {
      // contract creation vs call — for our txs `to` should be the contract
      if (!receipt.to || getAddress(receipt.to) !== this.contractAddress) {
        throw new BadRequestException('Transaction target contract mismatch');
      }
    }

    const parsed = this.findEvent(receipt, params.expectedEvent);
    if (!parsed) {
      throw new BadRequestException(
        `Expected event ${params.expectedEvent} not found in logs`,
      );
    }
    params.matchArgs?.(parsed);

    const record = await this.txModel.findOneAndUpdate(
      { txHash: params.txHash },
      {
        txHash: params.txHash,
        type: params.expectedType,
        blockNumber: receipt.blockNumber,
        chainId: this.chainId,
        contractAddress: this.contractAddress.toLowerCase(),
        sender: getAddress(tx.from).toLowerCase(),
        status: BlockchainTxStatus.CONFIRMED,
        productRef: params.productRef ?? null,
        transferRef: params.transferRef ?? null,
        eventArgs: this.serializeArgs(parsed),
      },
      { upsert: true, new: true },
    );

    return { idempotent: false, record, receipt, parsed };
  }

  async queryProductHistory(onChainProductId: string) {
    const topicProduct = zeroPadValue(onChainProductId, 32);
    const filter = {
      address: this.contractAddress,
      fromBlock: this.deploymentBlock || 0,
      toBlock: 'latest' as const,
      topics: [null, topicProduct],
    };
    const logs = await this.provider.getLogs(filter);
    const events = [];
    for (const log of logs) {
      try {
        const parsed = this.iface.parseLog(log);
        if (!parsed) continue;
        events.push({
          name: parsed.name,
          args: this.serializeArgs(parsed),
          txHash: log.transactionHash,
          blockNumber: log.blockNumber,
        });
      } catch {
        // ignore non-matching
      }
    }
    events.sort((a, b) => a.blockNumber - b.blockNumber);
    return events;
  }

  private findEvent(receipt: TransactionReceipt, eventName: string) {
    for (const log of receipt.logs) {
      if (getAddress(log.address) !== this.contractAddress) continue;
      try {
        const parsed = this.iface.parseLog(log);
        if (parsed?.name === eventName) return parsed;
      } catch {
        // continue
      }
    }
    return null;
  }

  private serializeArgs(parsed: LogDescription): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    parsed.fragment.inputs.forEach((input, i) => {
      const value = parsed.args[i];
      out[input.name] =
        typeof value === 'bigint' ? value.toString() : String(value);
    });
    return out;
  }
}

function ethersZero() {
  return '0x0000000000000000000000000000000000000000';
}
