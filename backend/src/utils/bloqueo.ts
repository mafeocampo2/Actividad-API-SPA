import { Prisma } from "../config/db";
import { Prisma as PrismaNS } from "../generated/prisma/client";

export type Tx = PrismaNS.TransactionClient;

/**
 * Ejecuta fn en una transacción, de a una por clave: si llegan varias peticiones a la vez,
 * las demás esperan a que termine la primera. El bloqueo se libera solo al terminar.
 * Dentro de fn usa solo "tx" (otra conexión no vería los cambios y podría agotar el pool).
 */
export const conBloqueo = <T>(prisma: Prisma, clave: string, fn: (tx: Tx) => Promise<T>): Promise<T> =>
    prisma.$transaction(
        async (tx) => {
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${clave}, 0))`;
            return fn(tx);
        },
        { maxWait: 10_000, timeout: 10_000 }
    );
