import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Wallet } from 'ethers';
import { WalletsService } from './wallets.service';

describe('WalletsService signature verify', () => {
  it('accepts a valid MetaMask-style personal_sign recovery', async () => {
    const wallet = Wallet.createRandom();
    const challengeModel = {
      findOne: jest.fn().mockReturnValue({
        sort: jest.fn().mockResolvedValue({
          _id: 'c1',
          message: 'hello-chainverify',
          expiresAt: new Date(Date.now() + 60_000),
          used: false,
        }),
      }),
      findOneAndUpdate: jest.fn().mockResolvedValue({ _id: 'c1', used: true }),
      deleteMany: jest.fn(),
    };
    const userModel = {
      findOne: jest.fn().mockResolvedValue(null),
      findByIdAndUpdate: jest.fn().mockResolvedValue({
        accountStatus: 'PENDING_APPROVAL',
      }),
    };
    const service = new WalletsService(
      challengeModel as never,
      userModel as never,
      { get: () => '300' } as unknown as ConfigService,
    );

    const signature = await wallet.signMessage('hello-chainverify');
    const result = await service.verifyChallenge(
      'user1',
      wallet.address,
      signature,
    );
    expect(result.walletAddress).toBe(wallet.address.toLowerCase());
    expect(challengeModel.findOneAndUpdate).toHaveBeenCalled();
  });

  it('rejects mismatched address', async () => {
    const wallet = Wallet.createRandom();
    const other = Wallet.createRandom();
    const challengeModel = {
      findOne: jest.fn().mockReturnValue({
        sort: jest.fn().mockResolvedValue({
          _id: 'c1',
          message: 'hello-chainverify',
          expiresAt: new Date(Date.now() + 60_000),
          used: false,
        }),
      }),
      findOneAndUpdate: jest.fn(),
      deleteMany: jest.fn(),
    };
    const service = new WalletsService(
      challengeModel as never,
      { findOne: jest.fn(), findByIdAndUpdate: jest.fn() } as never,
      { get: () => '300' } as unknown as ConfigService,
    );
    const signature = await wallet.signMessage('hello-chainverify');
    await expect(
      service.verifyChallenge('user1', other.address, signature),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(challengeModel.findOneAndUpdate).not.toHaveBeenCalled();
  });
});
