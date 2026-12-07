import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginUserDto {
  @IsString()
  @IsEmail()
  email!: string;

  // En login solo pedimos que exista; la política de contraseña
  // fuerte se valida al registrarse.
  @IsString()
  @MinLength(1)
  password!: string;
}
