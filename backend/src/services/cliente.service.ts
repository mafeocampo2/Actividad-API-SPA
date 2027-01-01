import { ClienteRequestDTO, ClienteResponseDTO } from "../dto/cliente.dto";
import { Prisma } from "../config/db";
import { Tx, conBloqueo } from "../utils/bloqueo";
import { IClienteService } from "./interfaces/cliente.interface";

// Minúsculas y sin tildes, para buscar "gomez" y encontrar "Gómez"
const normalizar = (texto: string): string =>
    texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

type FilaCliente = Omit<ClienteResponseDTO, "nombreCompleto">;

const aDTO = (c: FilaCliente): ClienteResponseDTO => ({ ...c, nombreCompleto: `${c.nombre} ${c.apellido}` });

const limpiar = (data: ClienteRequestDTO) => ({
    nombre: data.nombre.trim(),
    apellido: data.apellido.trim(),
    telefono: data.telefono.trim(),
    email: data.email.trim().toLowerCase()
});


export class ClienteService implements IClienteService {
    constructor(private prisma: Prisma) { }

    async crearCliente(data: ClienteRequestDTO): Promise<ClienteResponseDTO> {
        // De a uno: así dos registros simultáneos no calculan el mismo id
        const cliente = await conBloqueo(this.prisma, "cliente-id", async (tx) =>
            tx.cliente.create({
                data: {
                    id: await this.siguienteId(tx),
                    ...limpiar(data),
                    activo: true,
                    fechaRegistro: new Date().toISOString()
                }
            })
        );
        return aDTO(cliente);
    }

    async listarClientes(): Promise<ClienteResponseDTO[]> {
        const clientes = await this.prisma.cliente.findMany();
        // Orden de registro: c-1, c-2, ... c-10 (orden numérico, no de texto)
        return clientes.sort((a, b) => numero(a.id) - numero(b.id)).map(aDTO);
    }

    async buscarClientes(q: string): Promise<ClienteResponseDTO[]> {
        const todos = await this.listarClientes();
        const texto = normalizar(q);
        if (!texto) {
            return todos;
        }
        // La base no ignora tildes al comparar, así que el filtro se hace aquí
        const soloDigitos = texto.replace(/\s/g, "");
        return todos.filter((c) =>
            normalizar(c.nombreCompleto).includes(texto) ||
            c.telefono.replace(/\s/g, "").includes(soloDigitos) ||
            normalizar(c.email).includes(texto)
        );
    }

    async buscarPorId(id: string): Promise<ClienteResponseDTO | undefined> {
        const cliente = await this.prisma.cliente.findUnique({ where: { id } });
        return cliente ? aDTO(cliente) : undefined;
    }

    async actualizarCliente(id: string, data: ClienteRequestDTO): Promise<ClienteResponseDTO | undefined> {
        if (!(await this.prisma.cliente.findUnique({ where: { id } }))) {
            return undefined;
        }
        return aDTO(await this.prisma.cliente.update({ where: { id }, data: limpiar(data) }));
    }

    async eliminarCliente(id: string): Promise<boolean> {
        const { count } = await this.prisma.cliente.deleteMany({ where: { id } });
        return count > 0;
    }

    async existeEmail(email: string, excluirId?: string): Promise<boolean> {
        const cliente = await this.prisma.cliente.findUnique({ where: { email: email.trim().toLowerCase() } });
        return cliente !== null && cliente.id !== excluirId;
    }

    // "c-" + (el número más alto usado + 1). También mira las citas: si se reutilizara el id
    // de un cliente eliminado, el nuevo heredaría su historial.
    private async siguienteId(tx: Tx): Promise<string> {
        const clientes = await tx.cliente.findMany({ select: { id: true } });
        const citas = await tx.cita.findMany({ select: { clienteId: true }, distinct: ["clienteId"] });
        const ids = [...clientes.map((c) => c.id), ...citas.map((c) => c.clienteId)];
        const maximo = ids.reduce((max, id) => Math.max(max, numero(id)), 0);
        return `c-${maximo + 1}`;
    }
}

const numero = (id: string): number => Number(id.replace(/^c-/, "")) || 0;
