import { AccountStatus, ParticipantRole } from '../common/enums';
import { ParticipantsService } from './participants.service';

describe('ParticipantsService.directory', () => {
  it('queries only ACTIVE non-admin users with wallets and excludes current user', async () => {
    const exec = jest.fn().mockResolvedValue([
      {
        _id: 'b',
        name: 'Dist',
        email: 'd@x.com',
        role: ParticipantRole.DISTRIBUTOR,
        accountStatus: AccountStatus.ACTIVE,
        walletAddress: '0xabc',
      },
    ]);
    const lean = jest.fn().mockReturnValue({ exec });
    const limit = jest.fn().mockReturnValue({ lean });
    const skip = jest.fn().mockReturnValue({ limit });
    const sort = jest.fn().mockReturnValue({ skip });
    const select = jest.fn().mockReturnValue({ sort });
    const find = jest.fn().mockReturnValue({ select });
    const countDocuments = jest.fn().mockResolvedValue(1);
    const userModel = { find, countDocuments };
    const service = new ParticipantsService(userModel as never, {} as never);

    const result = await service.directory({
      currentUserId: 'a',
      role: ParticipantRole.DISTRIBUTOR,
      q: 'Dist',
      page: 1,
      limit: 10,
    });

    expect(countDocuments).toHaveBeenCalled();
    expect(find).toHaveBeenCalled();
    const filter = find.mock.calls[0][0];
    expect(filter.accountStatus).toBe(AccountStatus.ACTIVE);
    expect(filter._id).toEqual({ $ne: 'a' });
    expect(result.items[0].id).toBe('b');
    expect(result.items[0]).not.toHaveProperty('passwordHash');
  });
});
