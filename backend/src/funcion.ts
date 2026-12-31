// Entrada de la API en Neon Functions (ver neon.ts). En tu PC se usa main.ts.
// Neon entrega peticiones web (Request → Response) y Express necesita un servidor HTTP:
// se levanta uno interno, que solo se ve desde aquí, y se le reenvía cada petición.
import type { AddressInfo } from "node:net";
import { attachDatabasePool } from "@neon/functions";
import { pool } from "./config/db";
import { createserver } from "./server";

attachDatabasePool(pool);

const puerto = new Promise<number>((resolve, reject) => {
    const servidor = createserver().listen(0, "127.0.0.1");
    servidor.once("listening", () => resolve((servidor.address() as AddressInfo).port));
    servidor.once("error", reject);
});

// Cabeceras de la conexión, no del mensaje: no se reenvían
const DE_CONEXION = ["host", "connection", "keep-alive", "transfer-encoding", "content-length", "accept-encoding", "expect", "upgrade"];

const sinConexion = (originales: Headers): Headers => {
    const headers = new Headers(originales);
    DE_CONEXION.forEach((nombre) => headers.delete(nombre));
    return headers;
};

export default {
    async fetch(request: Request): Promise<Response> {
        const { pathname, search } = new URL(request.url);
        const conCuerpo = request.method !== "GET" && request.method !== "HEAD";
        const respuesta = await fetch(`http://127.0.0.1:${await puerto}${pathname}${search}`, {
            method: request.method,
            headers: sinConexion(request.headers),
            body: conCuerpo ? await request.arrayBuffer() : null,
            redirect: "manual"
        });
        return new Response(respuesta.body, { status: respuesta.status, headers: sinConexion(respuesta.headers) });
    }
};
