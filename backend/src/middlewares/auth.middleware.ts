import { NextFunction, Request, Response } from "express";
import { container } from "../config/containers";
import { AuthService } from "../services/auth.service";

/** Exige "Authorization: Bearer <token>" con una sesión vigente (401 si no). */
export const requiereSesion = async (req: Request, res: Response, next: NextFunction) => {
    const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? "")?.[1];
    const authService = container.resolve<AuthService>("authService");
    if (!token || !(await authService.sesionValida(token))) {
        res.status(401).json({ code: "UNAUTHORIZED", message: "a valid session is required" });
        return;
    }
    next();
};
