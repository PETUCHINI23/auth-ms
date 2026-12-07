# Auth MicroService

Registro, login con JWT, perfil y roles. Transporte NATS, base de datos MongoDB (Prisma 6).

## Columnas nuevas en `User`

`role` (USER/ADMIN), `phone`, `avatarUrl`, `isActive`, `lastLoginAt`.

- El **primer usuario** registrado (o los correos en `ADMIN_EMAILS`) queda como ADMIN.
- `auth.verify.user` consulta la BD, así que un cambio de rol o una cuenta desactivada
  aplican de inmediato.
- Al registrarse se emite `user.registered` (mail-ms manda la bienvenida).

## Development pasos

1. Clonar el proyecto y `npm install`
2. Crear un archivo `.env` basado en el archivo `.env.template`
3. Levantar la base de datos con `docker compose up -d`
4. Levantar el servidor de NATS
```
docker run -d --name nats-server -p 4222:4222 -p 8222:8222 nats
```
5. Sincronizar el esquema: `npx prisma db push`
6. Levantar el proyecto con `npm run start:dev`

## Mensajes

`auth.register.user`, `auth.login.user`, `auth.verify.user`, `auth.user.profile`,
`auth.user.update`, `auth.users.findAll`, `auth.user.changeStatus`.
