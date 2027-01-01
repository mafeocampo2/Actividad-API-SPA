import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../generated/prisma/client";
import { DATABASE_URL } from "./database-url";

// Pocas conexiones: en Neon cada copia de la API abre las suyas
const crearPool = () => new Pool({ connectionString: DATABASE_URL, max: 5 });

export const crearPrisma = (pool = crearPool()) =>
    new PrismaClient({ adapter: new PrismaPg(pool, { disposeExternalPool: true }) });

// Un solo pool de conexiones para toda la API
export const pool = crearPool();
export const prisma = crearPrisma(pool);

export type Prisma = typeof prisma;
