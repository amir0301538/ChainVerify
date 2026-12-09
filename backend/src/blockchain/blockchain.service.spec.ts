import { BlockchainService } from './blockchain.service';

describe('BlockchainService helpers', () => {
  it('deriveOnChainProductId is deterministic keccak id', () => {
    const { id } = require('ethers');
    const svc = Object.create(BlockchainService.prototype) as BlockchainService;
    const a = svc.deriveOnChainProductId('CV-1');
    const b = svc.deriveOnChainProductId('CV-1');
    expect(a).toEqual(b);
    expect(a).toEqual(id('CV-1'));
  });
});
