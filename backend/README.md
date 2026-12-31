# mi-app-backend

API REST en **Express 5 + TypeScript + Awilix** para la app móvil de agendamiento de citas (`mi-app`).
Sigue la misma arquitectura del proyecto base [ExpressTS-API-REST](https://github.com/juanjo525/ExpressTS-API-REST).

## Estructura

```
prisma/
├── schema.prisma              # tablas de la base de datos (PostgreSQL)
├── migrations/                # historial de cambios del esquema (se sube a git)
└── seed.ts                    # datos iniciales: usuario admin y servicios
prisma.config.ts               # configuración de Prisma (migraciones y seed)
.env.example                   # DATABASE_URL opcional
src/
├── config/
│   ├── containers.ts          # contenedor de inyección de dependencias (Awilix)
│   ├── database-url.ts        # de dónde sale la URL de la base (DATABASE_URL o la local)
│   ├── db.ts                  # conexión a la base de datos (Prisma + PostgreSQL)
│   └── horario.ts             # horario del salón
├── dto/                       # contratos de entrada/salida
├── services/                  # lógica de negocio (leen y escriben en la base)
│   └── interfaces/
├── routers/v1/                # rutas, montadas en /api/v1
├── utils/                     # fechas y contraseñas
├── generated/prisma/          # cliente generado por Prisma (NO se sube a git)
├── server.ts                  # crea la app de Express
└── main.ts                    # arranca el servidor en el puerto 3000
```

## Cómo correrlo

La primera vez (o en otro PC):

```bash
npm install          # instala dependencias y genera el cliente de Prisma
npm run db:local     # arranca PostgreSQL local (prisma dev); repetir tras reiniciar el PC
npm run db:setup     # crea las tablas y carga el usuario y los servicios
npm run dev          # modo desarrollo (tsx watch)
```

En producción: `npm run build && npm start`. El puerto sale de la variable `PORT` (3000 si no existe).

El servidor queda en `http://localhost:3000` (`GET /health` responde `{ "status": "ok" }`). Usuario de prueba: `admin@miapp.com` / `123456`.

## Base de datos

Los datos se guardan en **PostgreSQL** con **Prisma 7**, así que **no se pierden al reiniciar** el servidor.

| Comando | Qué hace |
|---|---|
| `npm run db:local` | Arranca un PostgreSQL local en el puerto 51214 (no hay que instalar Postgres). Se detiene con `npm run db:local:stop` |
| `npm run db:setup` | Aplica las migraciones y carga los datos iniciales. Seguro de repetir |
| `npm run db:seed` | Solo carga los datos iniciales (no duplica nada) |
| `npm run db:migrate -- --name <cambio>` | Después de editar `schema.prisma`: crea y aplica una migración nueva |
| `npm run db:reset` | **Borra todos los datos** y vuelve a crear la base desde cero |
| `npm run db:studio` | Abre Prisma Studio para ver y editar los datos en el navegador |

- La conexión sale de `backend/.env.local` (lo crea `neon init`), luego de `backend/.env` y, si no existe ninguno, del PostgreSQL local de `npm run db:local`. Ninguno de los dos archivos se sube a git. Los comandos se corren desde la carpeta `backend/`.
- **Cuidado:** con `.env.local` presente, todos los comandos usan la base de Neon, la misma de producción. `npm run db:reset` **borraría esos datos**. Para trabajar con la base local, cambia el nombre de ese archivo.
- La API publicada recibe la conexión directamente de Neon. Ver [Publicar en Neon](../README.md#publicar-en-neon).
- Las contraseñas se guardan con **scrypt** (`src/utils/password.ts`), nunca en texto plano.
- Las citas guardan una copia del nombre del cliente, del servicio y del precio, para que el historial no cambie si después se edita o se elimina el cliente.

## Horario del salón

De lunes a sábado, de 08:00 a 18:00, con turnos cada 30 minutos. Se configura en `src/config/horario.ts`. `POST /citas` y `PATCH /citas/:id` rechazan las citas fuera de ese horario (400 `FUERA_DE_HORARIO`).

## Endpoints

Todos exigen la cabecera `Authorization: Bearer <token>` con el token del login, menos `POST /auth/login` y `GET /health`. Sin un token vigente responden `401`. La sesión dura 7 días.

| # | Método | Ruta | Pantalla de la app | Descripción |
|---|--------|------|--------------------|-------------|
| 1 | POST | `/api/v1/auth/login` | Login | Inicia sesión y devuelve token + usuario |
| 2 | POST | `/api/v1/clientes` | Clientes | Registra un cliente |
| 2b | GET | `/api/v1/clientes` | Clientes / AgendarCita | Lista los clientes. Opcional `?q=` busca en nombre, teléfono y correo (sin distinguir mayúsculas ni tildes) |
| 2c | GET | `/api/v1/clientes/:id` | Clientes | Detalle de un cliente (404 si no existe) |
| 2d | PUT | `/api/v1/clientes/:id` | Clientes | Edita un cliente (409 si el correo ya es de otro cliente) |
| 2e | DELETE | `/api/v1/clientes/:id` | Clientes | Elimina un cliente (204). 409 `CLIENTE_CON_CITAS_PENDIENTES` si tiene citas PENDIENTE o CONFIRMADA |
| 2f | GET | `/api/v1/clientes/:id/citas` | Clientes | Historial de citas del cliente, de la más reciente a la más antigua |
| 3 | GET | `/api/v1/servicios` | Servicio | Lista los servicios disponibles |
| 4 | POST | `/api/v1/citas` | AgendarCita | Agenda una cita (valida cliente, servicio y cruces de horario) |
| 5 | GET | `/api/v1/citas` | Citas | Lista las citas (filtros `fecha`, `clienteId`, `estado`) |
| 5b | GET | `/api/v1/citas/:id` | AgendarCita (reagendar) | Detalle de una cita (404 si no existe) |
| 5c | PATCH | `/api/v1/citas/:id` | AgendarCita (reagendar) | Reagenda: body `{ fecha?, hora?, servicioId? }`. 409 si choca o si la cita no está PENDIENTE/CONFIRMADA; 400 `FUERA_DE_HORARIO` o `FECHA_PASADA` |
| 5d | PATCH | `/api/v1/citas/:id/estado` | Citas | Body `{ estado }` con `COMPLETADA` o `NO_ASISTIO`. 409 `CITA_NO_MODIFICABLE` si la cita no está PENDIENTE/CONFIRMADA |
| 5e | PATCH | `/api/v1/citas/:id/cancelar` | Citas | Cancela la cita y libera el horario. Body opcional `{ motivo }` (máx. 200; queda en `motivoCancelacion`). 409 `CITA_NO_MODIFICABLE` si no está PENDIENTE/CONFIRMADA |
| 6 | GET | `/api/v1/dashboard/resumen` | Inicio | Resumen del día: citas por estado, próxima cita, total de clientes e ingresos (opcionales `fecha`, `hora`) |
| 7 | GET | `/api/v1/disponibilidad` | AgendarCita | Turnos del día: `?fecha=&servicioId=` (opcional `excluirCitaId`). Cada turno: libre, `ocupado`, `pasado` o `cerrado` |
| 8 | GET | `/api/v1/reportes/resumen` | Reportes | `?desde=&hasta=` (YYYY-MM-DD). Ingresos (citas COMPLETADA), citas por estado (pendiente incluye CONFIRMADA), top 4 de servicios (sin canceladas), clientes nuevos y tasa de cancelación (0 a 1) |

### 1. Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "admin@miapp.com", "password": "123456" }
```

- `200` → `{ token, usuario }`
- `400` → faltan email o password
- `401` → credenciales inválidas

### 2. Crear cliente

```http
POST /api/v1/clientes
Content-Type: application/json

{ "nombre": "Laura", "apellido": "Gómez", "telefono": "3001234567", "email": "laura@mail.com" }
```

- `201` → cliente creado (con `id`, `nombreCompleto`, `fechaRegistro`)
- `400` → faltan campos
- `409` → ya existe un cliente con ese email

### 3. Listar servicios

```http
GET /api/v1/servicios
GET /api/v1/servicios?todos=true   # incluye inactivos
```

- `200` → arreglo de servicios (`id`, `nombre`, `descripcion`, `duracionMinutos`, `precio`, `activo`)

### 4. Agendar cita

```http
POST /api/v1/citas
Content-Type: application/json

{ "clienteId": "<id del cliente>", "servicioId": "s-1", "fecha": "2026-10-20", "hora": "10:00", "notas": "opcional" }
```

- `201` → cita creada en estado `PENDIENTE`, con `horaFin` calculada según la duración del servicio
- `400` → faltan campos, formato de fecha/hora inválido, `FUERA_DE_HORARIO` o `FECHA_PASADA`
- `404` → cliente o servicio no existe (o servicio inactivo)
- `409` → ya hay una cita que se cruza en ese horario

### 5. Listar citas

```http
GET /api/v1/citas
GET /api/v1/citas?fecha=2026-10-20
GET /api/v1/citas?clienteId=<id>&estado=PENDIENTE
```

- `200` → arreglo de citas ordenadas por fecha y hora
- `400` → fecha o estado inválido

Formato de error en todos los endpoints:

```json
{ "code": "BAD_REQUEST", "message": "..." }
```
