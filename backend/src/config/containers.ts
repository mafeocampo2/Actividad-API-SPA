import { createContainer, asFunction, asValue, InjectionMode } from "awilix";
import { Prisma, prisma } from "./db";
import { AuthService } from "../services/auth.service";
import { ClienteService } from "../services/cliente.service";
import { ServicioService } from "../services/servicio.service";
import { CitaService } from "../services/cita.service";
import { DashboardService } from "../services/dashboard.service";
import { ReporteService } from "../services/reporte.service";

interface Dependencias {
    prisma: Prisma;
    authService: AuthService;
    clienteService: ClienteService;
    servicioService: ServicioService;
    citaService: CitaService;
    dashboardService: DashboardService;
    reporteService: ReporteService;
}

// Las dependencias se pasan de forma explícita. El modo CLASSIC las busca por el nombre de
// los parámetros, y ese nombre puede cambiar cuando el código se empaqueta para la nube.
export const container = createContainer<Dependencias>({
    injectionMode: InjectionMode.PROXY,
});

container.register({
    prisma: asValue(prisma),
    authService: asFunction((d: Dependencias) => new AuthService(d.prisma)).singleton(),
    clienteService: asFunction((d: Dependencias) => new ClienteService(d.prisma)).singleton(),
    servicioService: asFunction((d: Dependencias) => new ServicioService(d.prisma)).singleton(),
    citaService: asFunction((d: Dependencias) => new CitaService(d.clienteService, d.servicioService, d.prisma)).singleton(),
    dashboardService: asFunction((d: Dependencias) => new DashboardService(d.citaService, d.clienteService)).singleton(),
    reporteService: asFunction((d: Dependencias) => new ReporteService(d.citaService, d.clienteService)).singleton()
});
