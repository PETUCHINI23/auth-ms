import {
  IsMongoId,
  IsOptional,
  IsPhoneNumber,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateProfileDto {
  // Lo inyecta el gateway a partir del token, nunca viene del cliente
  @IsMongoId()
  id!: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsPhoneNumber('MX')
  phone?: string;

  @IsOptional()
  @IsUrl()
  avatarUrl?: string;
}
