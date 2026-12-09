import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsEthereumAddress, IsNotEmpty, IsString } from 'class-validator';
import { CurrentUser, type AuthUser } from '../common/decorators';
import { WalletsService } from './wallets.service';


class VerifyWalletDto {
  @ApiProperty()
  @IsEthereumAddress()
  walletAddress!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  signature!: string;
}

@ApiTags('wallets')
@ApiBearerAuth()
@Controller('wallets')
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('challenge')
  challenge(@CurrentUser() user: AuthUser) {
    return this.walletsService.createChallenge(user.userId);
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('verify')
  verify(@CurrentUser() user: AuthUser, @Body() dto: VerifyWalletDto) {

    return this.walletsService.verifyChallenge(
      user.userId,
      dto.walletAddress,
      dto.signature,
    );
  }
}
