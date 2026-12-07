import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { NATS_SERVICE, envs } from 'src/config';

// Cliente NATS para que auth-ms pueda EMITIR eventos (ej. user.registered)
const natsClient = ClientsModule.register([
  {
    name: NATS_SERVICE,
    transport: Transport.NATS,
    options: {
      servers: envs.natsServers,
    },
  },
]);

@Module({
  imports: [natsClient],
  exports: [natsClient],
})
export class NatsModule {}
