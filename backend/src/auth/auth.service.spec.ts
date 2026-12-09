import { ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ParticipantRole } from '../common/enums';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const userModel = {
    findOne: jest.fn(),
    create: jest.fn(),
    findById: jest.fn(),
  };
  const jwt = { sign: jest.fn().mockReturnValue('token') };
  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(
      userModel as never,
      jwt as unknown as JwtService,
    );
  });

  it('rejects ADMIN self-registration', async () => {
    await expect(
      service.register({
        name: 'A',
        email: 'a@b.com',
        password: 'password1',
        requestedRole: ParticipantRole.ADMIN,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects duplicate email', async () => {
    userModel.findOne.mockResolvedValue({ email: 'a@b.com' });
    await expect(
      service.register({
        name: 'A',
        email: 'a@b.com',
        password: 'password1',
        requestedRole: ParticipantRole.MANUFACTURER,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
