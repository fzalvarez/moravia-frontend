import api from "@/shared/lib/axios";
import type { Paquete } from "../types";

export type FiltroPaquetes = { estado?: string; departamento_id?: string; desde?: string; hasta?: string };
export type PaqueteNuevo = { departamento_id: string; remitente?: string; descripcion?: string; clave_idempotencia: string };

const limpio = (f: object) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== ""));

export const clavesPaquetes = {
  todas: ["paquetes"] as const,
  lista: (f: FiltroPaquetes) => ["paquetes", "lista", f] as const,
};

export const listarPaquetes = async (f: FiltroPaquetes): Promise<Paquete[]> =>
  (await api.get<Paquete[]>("/paquetes", { params: limpio(f) })).data;

export const registrarPaquete = async (d: PaqueteNuevo): Promise<Paquete> => (await api.post<Paquete>("/paquetes", d)).data;

export const marcarEntrega = async (id: string, entregado_a: string): Promise<Paquete> =>
  (await api.post<Paquete>(`/paquetes/${id}/entrega`, { entregado_a })).data;
