import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '@prisma/client';

import { PrismaService } from 'src/prisma/prisma.service';
import { envs, NATS_SERVICE } from 'src/config';
import { PaginationDto } from 'src/common/dto';
import {
  ChangeUserStatusDto,
  LoginUserDto,
  RegisterUserDto,
  UpdateProfileDto,
} from './dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { JwtTokenPayload } from './interfaces/jwt-token-payload.interface';

@Injectable()
export class AuthService {
  private readonly logger = new Logger('AuthService');

  constructor(
    private prisma: PrismaService,
    private readonly jwtService: JwtService,
    @Inject(NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  signJWT(payload: JwtPayload) {
    return this.jwtService.sign(payload);
  }

  /** Lo que viaja en el token (mínimo indispensable) */
  private toPayload(user: User): JwtPayload {
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  }

  /** Lo que se regresa al cliente (nunca el password) */
  private toPublicUser(user: User) {
    const { password: _password, ...publicUser } = user;
    return publicUser;
  }

  private handleError(error: unknown): never {
    if (error instanceof RpcException) throw error;
    this.logger.error(error);
    throw new RpcException({
      status: HttpStatus.BAD_REQUEST,
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }

  async registerUser(registerUserDto: RegisterUserDto) {
    const { email, name, password, phone } = registerUserDto;
    const normalizedEmail = email.toLowerCase();
    try {
      const user = await this.prisma.user.findUnique({
        where: { email: normalizedEmail },
      });
      if (user) {
        throw new RpcException({
          status: HttpStatus.BAD_REQUEST,
          message: 'User already exists',
        });
      }

      // El primer usuario del sistema, o los correos listados en ADMIN_EMAILS,
      // se crean como ADMIN para poder administrar eventos desde el front.
      const totalUsers = await this.prisma.user.count();
      const isAdmin =
        totalUsers === 0 || envs.adminEmails.includes(normalizedEmail);

      const newUser = await this.prisma.user.create({
        data: {
          email: normalizedEmail,
          password: bcrypt.hashSync(password, 10),
          name,
          phone,
          role: isAdmin ? 'ADMIN' : 'USER',
          lastLoginAt: new Date(),
        },
      });

      // Evento para mail-ms (correo de bienvenida). emit = fire & forget
      this.client.emit('user.registered', {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
      });

      return {
        user: this.toPublicUser(newUser),
        token: this.signJWT(this.toPayload(newUser)),
      };
    } catch (error) {
      this.handleError(error);
    }
  }

  async loginUser(loginUserDto: LoginUserDto) {
    const { email, password } = loginUserDto;
    try {
      const user = await this.prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });
      if (!user || !bcrypt.compareSync(password, user.password)) {
        throw new RpcException({
          status: HttpStatus.BAD_REQUEST,
          message: 'Invalid credentials',
        });
      }
      if (!user.isActive) {
        throw new RpcException({
          status: HttpStatus.FORBIDDEN,
          message: 'User account is disabled',
        });
      }

      const updated = await this.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      return {
        user: this.toPublicUser(updated),
        token: this.signJWT(this.toPayload(updated)),
      };
    } catch (error) {
      this.handleError(error);
    }
  }

  async verifyToken(token: string) {
    let decoded: JwtTokenPayload;
    try {
      decoded = this.jwtService.verify<JwtTokenPayload>(token, {
        secret: envs.jwtSecret,
      });
    } catch {
      throw new RpcException({
        status: HttpStatus.UNAUTHORIZED,
        message: 'Invalid Token',
      });
    }

    // Se consulta la BD para que un cambio de rol o una cuenta desactivada
    // se reflejen de inmediato (y no hasta que expire el token).
    const user = await this.prisma.user.findUnique({
      where: { id: decoded.id },
    });
    if (!user || !user.isActive) {
      throw new RpcException({
        status: HttpStatus.UNAUTHORIZED,
        message: 'Invalid Token',
      });
    }

    const payload = this.toPayload(user);
    return {
      user: payload,
      token: this.signJWT(payload),
    };
  }

  async findProfile(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new RpcException({
        status: HttpStatus.NOT_FOUND,
        message: `User ${id} not found`,
      });
    }
    return this.toPublicUser(user);
  }

  async updateProfile(updateProfileDto: UpdateProfileDto) {
    const { id, ...data } = updateProfileDto;
    await this.findProfile(id);
    try {
      const user = await this.prisma.user.update({ where: { id }, data });
      return {
        user: this.toPublicUser(user),
        // Token nuevo porque el nombre viaja dentro del payload
        token: this.signJWT(this.toPayload(user)),
      };
    } catch (error) {
      this.handleError(error);
    }
  }

  async findAllUsers(paginationDto: PaginationDto) {
    const { page, limit } = paginationDto;
    const total = await this.prisma.user.count();
    const users = await this.prisma.user.findMany({
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
    return {
      data: users.map((user) => this.toPublicUser(user)),
      meta: { total, page, lastPage: Math.ceil(total / limit) },
    };
  }

  async changeUserStatus(changeUserStatusDto: ChangeUserStatusDto) {
    const { id, ...data } = changeUserStatusDto;
    await this.findProfile(id);
    const user = await this.prisma.user.update({ where: { id }, data });
    return this.toPublicUser(user);
  }
}
