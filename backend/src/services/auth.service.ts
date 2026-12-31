import { createHash, randomBytes } from "node:crypto";
import { LoginRequestDTO, LoginResponseDTO } from "../dto/auth.dto";
import { Prisma } from "../config/db";
import { verificarPassword } from "../utils/password";
import { IAuthService } from "./interfaces/auth.interface";

const DURACION_SESION_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

const hashToken = (token: string): string => createHash("sha256").update(token).digest("hex");


export class AuthService implements IAuthService {
    constructor(private prisma: Prisma) { }

    async login(data: LoginRequestDTO): Promise<LoginResponseDTO | null> {
        const usuario = await this.prisma.usuario.findUnique({ where: { email: data.email.trim().toLowerCase() } });
        if (!usuario || !verificarPassword(data.password, usuario.passwordHash)) {
            return null;
        }

        const token = randomBytes(32).toString("hex");
        const ahora = Date.now();
        // De paso se borran las sesiones vencidas
        await this.prisma.sesion.deleteMany({ where: { expira: { lte: new Date(ahora) } } });
        await this.prisma.sesion.create({
            data: { tokenHash: hashToken(token), usuarioId: usuario.id, expira: new Date(ahora + DURACION_SESION_MS) }
        });

        return {
            token,
            usuario: {
                id: usuario.id,
                nombre: usuario.nombre,
                email: usuario.email,
                rol: usuario.rol
            }
        };
    }

    async sesionValida(token: string): Promise<boolean> {
        const sesion = await this.prisma.sesion.findUnique({ where: { tokenHash: hashToken(token) } });
        return sesion !== null && sesion.expira > new Date();
    }
}
