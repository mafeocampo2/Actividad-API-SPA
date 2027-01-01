import { Router } from "express";
import { requiereSesion } from "../../middlewares/auth.middleware";
import { authRouter } from "./auth.route";
import { clienteRouter } from "./cliente.route";
import { servicioRouter } from "./servicio.route";
import { citaRouter } from "./cita.route";
import { dashboardRouter } from "./dashboard.route";
import { disponibilidadRouter } from "./disponibilidad.route";
import { reporteRouter } from "./reporte.route";

export const routerV1 = Router();

routerV1.use("/auth", authRouter);

// Todo lo que sigue exige haber iniciado sesión
routerV1.use(requiereSesion);
routerV1.use("/clientes", clienteRouter);
routerV1.use("/servicios", servicioRouter);
routerV1.use("/citas", citaRouter);
routerV1.use("/dashboard", dashboardRouter);
routerV1.use("/disponibilidad", disponibilidadRouter);
routerV1.use("/reportes", reporteRouter);
