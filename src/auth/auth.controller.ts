import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import {
  ChangeUserStatusDto,
  LoginUserDto,
  RegisterUserDto,
  UpdateProfileDto,
} from './dto';
import { PaginationDto } from 'src/common/dto';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern('auth.register.user')
  registerUser(@Payload() registerUserDto: RegisterUserDto) {
    return this.authService.registerUser(registerUserDto);
  }

  @MessagePattern('auth.login.user')
  loginUser(@Payload() loginUserDto: LoginUserDto) {
    return this.authService.loginUser(loginUserDto);
  }

  @MessagePattern('auth.verify.user')
  verifyToken(@Payload() token: string) {
    return this.authService.verifyToken(token);
  }

  @MessagePattern('auth.user.profile')
  findProfile(@Payload('id') id: string) {
    return this.authService.findProfile(id);
  }

  @MessagePattern('auth.user.update')
  updateProfile(@Payload() updateProfileDto: UpdateProfileDto) {
    return this.authService.updateProfile(updateProfileDto);
  }

  @MessagePattern('auth.users.findAll')
  findAllUsers(@Payload() paginationDto: PaginationDto) {
    return this.authService.findAllUsers(paginationDto);
  }

  @MessagePattern('auth.user.changeStatus')
  changeUserStatus(@Payload() changeUserStatusDto: ChangeUserStatusDto) {
    return this.authService.changeUserStatus(changeUserStatusDto);
  }
}
