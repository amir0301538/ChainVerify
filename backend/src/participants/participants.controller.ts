import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import {
  IsEthereumAddress,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CurrentUser, Roles, type AuthUser } from '../common/decorators';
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

class DirectoryQueryDto {
  @ApiPropertyOptional({ enum: ParticipantRole })
  @IsOptional()
  @IsEnum(ParticipantRole)
  role?: ParticipantRole;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

@ApiTags('participants')
@ApiBearerAuth()
@Controller('participants')
export class ParticipantsController {
  constructor(private readonly participantsService: ParticipantsService) {}

  /** ACTIVE authenticated users — eligible transfer recipients (no secrets). */
  @Get('directory')
  directory(@CurrentUser() user: AuthUser, @Query() query: DirectoryQueryDto) {
    return this.participantsService.directory({
      currentUserId: user.userId,
      role: query.role,
      q: query.q,
      page: query.page,
      limit: query.limit,
    });
  }

  @Roles(ParticipantRole.ADMIN)
  @Get()
  list(@Query('status') status?: AccountStatus) {
    if (status && !Object.values(AccountStatus).includes(status)) {
      return this.participantsService.listApplications();
    }
    return this.participantsService.listApplications(status);
  }

  @Roles(ParticipantRole.ADMIN)
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.participantsService.getStatus(id);
  }

  @Roles(ParticipantRole.ADMIN)
  @Post(':id/approve')
  approve(@Param('id') id: string) {
    return this.participantsService.approve(id);
  }

  @Roles(ParticipantRole.ADMIN)
  @Post(':id/reject')
  reject(@Param('id') id: string, @Body() dto: RejectDto) {
    return this.participantsService.reject(id, dto.reason);
  }

  @Roles(ParticipantRole.ADMIN)
  @Post(':id/confirm-onchain')
  confirmOnChain(@Param('id') id: string, @Body() dto: ConfirmOnChainDto) {
    return this.participantsService.confirmOnChain(
      id,
      dto.txHash,
      dto.adminWallet,
    );
  }
}
