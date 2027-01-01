// Cambia la contraseña de un usuario:  npm run admin:clave [correo]
// La clave se escribe en la terminal (no se ve) y se cierran las sesiones abiertas.
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { crearPrisma } from "../src/config/db";
import { hashPassword } from "../src/utils/password";

const MINIMO = 10;
const email = (process.argv[2] ?? "admin@miapp.com").trim().toLowerCase();

const preguntar = (texto: string): Promise<string> =>
    new Promise((resolve) => {
        process.stdout.write(texto);
        const oculto = new Writable({ write: (_datos, _codificacion, listo) => listo() });
        const lector = createInterface({ input: process.stdin, output: oculto, terminal: true });
        lector.once("SIGINT", () => process.exit(1));
        lector.question("", (respuesta) => {
            lector.close();
            process.stdout.write("\n");
            resolve(respuesta);
        });
    });

async function main() {
    if (!process.stdin.isTTY) throw new Error("Corre este comando en una terminal interactiva");
    const clave = await preguntar(`Clave nueva para ${email} (mínimo ${MINIMO} caracteres): `);
    if (clave.length < MINIMO) throw new Error(`La clave debe tener al menos ${MINIMO} caracteres`);
    if ((await preguntar("Escríbela otra vez: ")) !== clave) throw new Error("Las claves no coinciden");

    const prisma = crearPrisma();
    try {
        await prisma.$transaction([
            prisma.usuario.update({ where: { email }, data: { passwordHash: hashPassword(clave) } }),
            prisma.sesion.deleteMany({ where: { usuario: { email } } })
        ]);
    } finally {
        await prisma.$disconnect();
    }
    console.log("Clave cambiada. Las sesiones abiertas se cerraron.");
}

main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
