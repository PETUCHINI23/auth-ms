import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {
  HttpStatus,
  Logger,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import {
  MicroserviceOptions,
  RpcException,
  Transport,
} from '@nestjs/microservices';
import { envs } from './config/envs';

// Junta los mensajes de validación, incluyendo los de objetos anidados
const flattenErrors = (errors: ValidationError[]): string[] =>
  errors.flatMap((error) => [
    ...Object.values(error.constraints ?? {}),
    ...flattenErrors(error.children ?? []),
  ]);

async function bootstrap() {
  const logger = new Logger('Main-Auth');
  logger.log(envs.natsServers);
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.NATS,
      options: { servers: envs.natsServers },
    },
  );
  app.enableShutdownHooks();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      // Errores de validación como RpcException para que el gateway responda 400
      exceptionFactory: (errors) =>
        new RpcException({
          status: HttpStatus.BAD_REQUEST,
          message: flattenErrors(errors),
        }),
    }),
  );
  await app.listen();
  logger.log(`Auth microservice running on port ${envs.port}`);
}
void bootstrap();
