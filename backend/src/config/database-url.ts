// URL de la base de datos PostgreSQL. Se usa la primera que exista:
// 1. La variable DATABASE_URL del sistema (Neon la pone en la API publicada).
// 2. backend/.env.local (lo crea la herramienta de Neon) y luego backend/.env.
// 3. El Postgres local que arranca `npm run db:local` (prisma dev).
const delSistema = process.env.DATABASE_URL;

// loadEnvFile no reemplaza variables que ya existen: el primer archivo tiene prioridad
for (const archivo of [".env.local", ".env"]) {
    try {
        process.loadEnvFile(archivo);
    } catch {
        // el archivo no existe
    }
}

// Con Neon se prefiere la conexión directa (UNPOOLED): las migraciones la necesitan
export const DATABASE_URL =
    delSistema ??
    process.env.DATABASE_URL_UNPOOLED ??
    process.env.DATABASE_URL ??
    "postgres://postgres:postgres@localhost:51214/template1?sslmode=disable";
