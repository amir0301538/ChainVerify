import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';
import {
  CurrentUser,
  RequireActive,
  type AuthUser,
} from '../common/decorators';
import { TransfersService } from './transfers.service';

class InitiateTransferDto {
  @ApiProperty()
  @IsMongoId()
  recipientUserId!: string;
}

class ConfirmTxDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  txHash!: string;
}

@ApiTags('transfers')
@ApiBearerAuth()
@Controller()
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @RequireActive()
  @Post('products/:id/transfers')
  initiate(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: InitiateTransferDto,
  ) {
    return this.transfersService.initiate(user, id, dto.recipientUserId);
  }

  @Get('products/:id/transfers')
  list(@Param('id') id: string) {
    return this.transfersService.listForProduct(id);
  }

  @RequireActive()
  @Post('transfers/:id/confirm-initiation')
  confirmInitiation(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: ConfirmTxDto,
  ) {
    return this.transfersService.confirmInitiation(user, id, dto.txHash);
  }

  @RequireActive()
  @Post('transfers/:id/confirm-receipt')
  confirmReceipt(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: ConfirmTxDto,
  ) {
    return this.transfersService.confirmReceipt(user, id, dto.txHash);
  }
}
