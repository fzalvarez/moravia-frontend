import api from "@/shared/lib/axios";
import type { Visita } from "../types";

export type FiltroVisitas = { desde?: string; hasta?: string; estado?: string; departamento_id?: string; codigo?: string };

const limpio = (f: object) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== ""));

export const clavesVisitas = {
  todas: ["visitas"] as const,
  lista: (f: FiltroVisitas) => ["visitas", "lista", f] as const,
  codigo: (c: string) => ["visitas", "codigo", c] as const,
};

export const listarVisitas = async (f: FiltroVisitas): Promise<Visita[]> =>
  (await api.get<Visita[]>("/visitas", { params: limpio(f) })).data;

export const buscarVisita = async (codigo: string): Promise<Visita> =>
  (await api.get<Visita>(`/visitas/codigo/${encodeURIComponent(codigo)}`)).data;

export const marcarIngreso = async (id: string): Promise<Visita> => (await api.post<Visita>(`/visitas/${id}/ingreso`)).data;

export const anularVisita = async (id: string, motivo: string): Promise<Visita> =>
  (await api.post<Visita>(`/visitas/${id}/anular`, { motivo })).data;
