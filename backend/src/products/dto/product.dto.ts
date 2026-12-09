import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class CreateProductDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  productName!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  manufacturer!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  batchNumber!: string;

  @ApiProperty({ example: '2026-01-15' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}/, {
    message: 'manufacturingDate must start with YYYY-MM-DD',
  })
  manufacturingDate!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  productDescription!: string;
}

export class ConfirmRegistrationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  txHash!: string;
}
