# mi-app

App de agendamiento de citas. Este repositorio contiene los dos proyectos:

```
backend/    API REST en Express 5 + TypeScript + Awilix (puerto 3000)
frontend/   App móvil en Expo / React Native
```

Cada carpeta tiene su propio `package.json` y su propio `node_modules`.
Los detalles de la API (endpoints, ejemplos) están en [backend/README.md](backend/README.md).

## Instalar

```bash
npm run install:all
npm run db:local         # arranca PostgreSQL en tu PC (sin instalar nada más)
npm run db:setup         # crea las tablas y carga el usuario y los servicios (solo la primera vez)
```

Los datos se guardan en **PostgreSQL** y no se pierden al reiniciar. Después de reiniciar el PC, vuelve a correr `npm run db:local` antes del backend. Más detalles en [backend/README.md](backend/README.md#base-de-datos).

## Publicar en Neon

La base de datos y la API están en [Neon](https://neon.com) (plan gratis), en el proyecto `mi-app`. La API corre como una Neon Function: se define en [backend/neon.ts](backend/neon.ts) y entra por `backend/src/funcion.ts`.

**API:** https://br-billowing-breeze-bmdhopwe-api.compute.c-18.us-east-1.aws.neon.tech (pruébala en `/health`)

Subir cambios a GitHub **no** publica la API. Para publicarla, desde `backend/`:

```bash
npm install -g neon      # solo la primera vez
neon login               # solo la primera vez
npm run db:setup         # si hay migraciones nuevas
npm run publicar
```

En otro PC, primero vincula el proyecto con `neon link`: crea `.env.local` con la conexión, que no se sube a git.

Para cambiar la contraseña del administrador: `npm run admin:clave` (desde `backend/`). **Hazlo antes de registrar clientes reales**: la clave de prueba es pública.

## Correr

Abre dos terminales en la raíz del repo:

```bash
npm run dev:backend      # API en http://localhost:3000
```

```bash
npm run start:frontend   # Expo (o npm run android / ios / web)
```

Usuario de prueba para el login: `admin@miapp.com` / `123456`.

## Pantallas de la app

| Pantalla | API que usa |
|----------|-------------|
| Login | `POST /auth/login` |
| Clientes | `POST /clientes`, `GET /clientes` |
| Servicios | `GET /servicios` |
| Agendar cita | `GET /clientes`, `GET /servicios`, `POST /citas` |
| Citas | `GET /citas?fecha=` |

El cliente HTTP está en `frontend/src/api/`.

## Generar el APK (Android)

El APK se compila en la nube con **EAS Build** de Expo, sin instalar Android Studio. Ya trae la API de Neon configurada (`frontend/eas.json`), así que funciona desde cualquier red.

1. Crea una cuenta gratis en [expo.dev](https://expo.dev).
2. En la carpeta `frontend/` (el último comando también funciona desde la raíz):

   ```bash
   npm install
   npx eas-cli@latest login
   npm run build:apk
   ```

3. La primera vez pregunta si crear el proyecto en EAS (**Yes**) y si generar el keystore de Android (**Yes**).
4. El build tarda unos 10 a 20 minutos. Al terminar muestra un enlace y un código QR para descargar el `.apk`; también queda en expo.dev → tu proyecto → Builds.
5. En el celular Android, abre el enlace, descarga el APK y permite instalar apps de origen desconocido.

Para cambiar la URL de la API del APK, edita `EXPO_PUBLIC_API_URL` en `frontend/eas.json` y vuelve a generar el build.

## URL de la API

La app elige la URL sola según dónde corre:

| Dónde corre la app | URL que usa |
|--------------------|-------------|
| Navegador (`npm run web`) | `http://<host de la página>:3000/api/v1` |
| Emulador Android | `http://10.0.2.2:3000/api/v1` |
| Simulador iOS | `http://localhost:3000/api/v1` |
| **Celular físico (Expo Go)** | Hay que configurarla (ver abajo) |

En un celular físico, `localhost` es el propio celular. Copia `frontend/.env.example` como `frontend/.env`,
pon la IP de tu PC (`ipconfig` → Dirección IPv4) y reinicia Expo:

```
EXPO_PUBLIC_API_URL=http://192.168.1.10:3000/api/v1
```

El celular y el PC deben estar en la misma red WiFi, y el firewall de Windows debe permitir Node en el puerto 3000.
