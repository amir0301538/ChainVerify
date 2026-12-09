import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  Public,
  RequireActive,
  Roles,
  type AuthUser,
} from '../common/decorators';
import { ParticipantRole } from '../common/enums';
import { ConfirmRegistrationDto, CreateProductDto } from './dto/product.dto';
import { ProductsService } from './products.service';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @ApiBearerAuth()
  @Roles(ParticipantRole.MANUFACTURER)
  @RequireActive()
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateProductDto) {
    return this.productsService.create(user, dto);
  }

  @ApiBearerAuth()
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.productsService.list(user);
  }

  @ApiBearerAuth()
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.productsService.getOne(id);
  }

  @ApiBearerAuth()
  @Get(':id/history')
  history(@Param('id') id: string) {
    return this.productsService.history(id);
  }

  @Public()
  @Get(':id/verify')
  verify(@Param('id') id: string) {
    return this.productsService.verify(id);
  }

  @ApiBearerAuth()
  @Roles(ParticipantRole.MANUFACTURER)
  @RequireActive()
  @Post(':id/confirm-registration')
  confirmRegistration(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: ConfirmRegistrationDto,
  ) {
    return this.productsService.confirmRegistration(user, id, dto);
  }
}
