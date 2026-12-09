import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
  MinLength,
  NotEquals,
} from 'class-validator';
import { ParticipantRole } from '../../common/enums';

export class RegisterDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({
    enum: [
      ParticipantRole.MANUFACTURER,
      ParticipantRole.DISTRIBUTOR,
      ParticipantRole.RETAILER,
    ],
  })
  @IsEnum(ParticipantRole)
  @NotEquals(ParticipantRole.ADMIN, {
    message: 'Cannot self-register as ADMIN',
  })
  requestedRole!: ParticipantRole;
}

export class LoginDto {
  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  password!: string;
}
