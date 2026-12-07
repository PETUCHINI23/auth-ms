import 'dotenv/config';
import joi from 'joi';

interface EnvVars {
  PORT: number;
  NATS_SERVERS: string;
  DATABASE_URL: string;
  JWT_SECRET: string;
  ADMIN_EMAILS: string;
}

//Validador de esquema
const envsSchema = joi
  .object<EnvVars>({
    PORT: joi.number().integer().min(1).max(65535).required(),
    NATS_SERVERS: joi.string().required(),
    DATABASE_URL: joi.string().required(),
    JWT_SECRET: joi.string().required(),
    // Correos (separados por coma) que se registran automáticamente como ADMIN
    ADMIN_EMAILS: joi.string().allow('').default(''),
  })
  .unknown(true);

const result = envsSchema.validate(process.env, { abortEarly: false });
if (result.error) {
  throw new Error(`Config validation error: ${result.error.message}`);
}

const envVars = result.value;

export const envs = {
  port: envVars.PORT,
  databaseUrl: envVars.DATABASE_URL,
  jwtSecret: envVars.JWT_SECRET,
  natsServers: envVars.NATS_SERVERS.split(',')
    .map((server) => server.trim())
    .filter((server) => server.length > 0),
  adminEmails: envVars.ADMIN_EMAILS.split(',')
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.length > 0),
} as const;
