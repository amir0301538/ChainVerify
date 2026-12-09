import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import {
  IsEnum,
  IsEthereumAddress,
  IsOptional,
  IsString,
} from 'class-validator';
import { Roles } from '../common/decorators';
import { AccountStatus, ParticipantRole } from '../common/enums';
import { ParticipantsService } from './participants.service';

class RejectDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}

class ConfirmOnChainDto {
  @ApiProperty()
  @IsString()
  txHash!: string;

  @ApiProperty({ description: 'Admin wallet that signed the authorize tx' })
  @IsEthereumAddress()
  adminWallet!: string;
}

@ApiTags('participants')
@ApiBearerAuth()
@Roles(ParticipantRole.ADMIN)
@Controller('participants')
export class ParticipantsController {
  constructor(private readonly participantsService: ParticipantsService) {}

  @Get()
  list(@Query('status') status?: AccountStatus) {
    if (status && !Object.values(AccountStatus).includes(status)) {
      return this.participantsService.listApplications();
    }
    return this.participantsService.listApplications(status);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.participantsService.getStatus(id);
  }

  @Post(':id/approve')
  approve(@Param('id') id: string) {
    return this.participantsService.approve(id);
  }

  @Post(':id/reject')
  reject(@Param('id') id: string, @Body() dto: RejectDto) {
    return this.participantsService.reject(id, dto.reason);
  }

  @Post(':id/confirm-onchain')
  confirmOnChain(@Param('id') id: string, @Body() dto: ConfirmOnChainDto) {
    return this.participantsService.confirmOnChain(
      id,
      dto.txHash,
      dto.adminWallet,
    );
  }
}

// silence unused import if tree-shaken oddly
void IsEnum;
