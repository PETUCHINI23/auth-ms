import { IsBoolean, IsEnum, IsMongoId, IsOptional } from 'class-validator';

export class ChangeUserStatusDto {
  @IsMongoId()
  id!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsEnum(['USER', 'ADMIN'])
  role?: 'USER' | 'ADMIN';
}
