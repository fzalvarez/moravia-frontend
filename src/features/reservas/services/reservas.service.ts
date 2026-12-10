import { isAxiosError } from "axios";
import api from "@/shared/lib/axios";
import type {
  Bloqueo,
  BloqueoEntrada,
  ConfiguracionReservas,
  ConfiguracionReservasEntrada,
  Reserva,
  ReservaDisponibilidad,
  ReservaEnNombreEntrada,
} from "../types";

export type FiltroReservas = { area_id?: string; departamento_id?: string; estado?: string; desde?: string; hasta?: string };

/** Quita los filtros vacíos para no enviarlos. */
const limpio = (f: object) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== ""));

export const clavesReservas = {
  todas: ["reservas"] as const,
  lista: (f: FiltroReservas) => ["reservas", "lista", f] as const,
  uno: (id: string) => ["reservas", id] as const,
  disponibilidad: (areaId: string, fecha: string) => ["reservas", "disponibilidad", areaId, fecha] as const,
  bloqueos: (areaId: string) => ["reservas", "bloqueos", areaId] as const,
  configuracion: ["reservas", "configuracion"] as const,
};

export const listarReservas = async (f: FiltroReservas): Promise<Reserva[]> =>
  (await api.get<Reserva[]>("/reservas", { params: limpio(f) })).data;

export const obtenerReserva = async (id: string): Promise<Reserva> => (await api.get<Reserva>(`/reservas/${id}`)).data;

export const aprobarReserva = async (id: string): Promise<Reserva> => (await api.post<Reserva>(`/reservas/${id}/aprobar`)).data;

export const rechazarReserva = async (id: string, motivo: string): Promise<Reserva> =>
  (await api.post<Reserva>(`/reservas/${id}/rechazar`, { motivo })).data;

export const cancelarReserva = async (id: string, motivo: string): Promise<Reserva> =>
  (await api.post<Reserva>(`/reservas/${id}/cancelar`, { motivo })).data;

export const registrarReservaEnNombreDe = async (d: ReservaEnNombreEntrada): Promise<Reserva> =>
  (await api.post<Reserva>("/reservas/en-nombre-de", d)).data;

export const disponibilidadArea = async (areaId: string, fecha: string): Promise<ReservaDisponibilidad> =>
  (await api.get<ReservaDisponibilidad>(`/areas-comunes/${areaId}/disponibilidad`, { params: { fecha } })).data;

export const listarBloqueos = async (areaId: string): Promise<Bloqueo[]> =>
  (await api.get<Bloqueo[]>(`/areas-comunes/${areaId}/bloqueos`)).data;

export const crearBloqueo = async (areaId: string, d: BloqueoEntrada): Promise<Bloqueo> =>
  (await api.post<Bloqueo>(`/areas-comunes/${areaId}/bloqueos`, d)).data;

export const levantarBloqueo = async (bloqueoId: string): Promise<Bloqueo> =>
  (await api.post<Bloqueo>(`/areas-comunes/bloqueos/${bloqueoId}/levantar`)).data;

export const obtenerConfiguracionReservas = async (): Promise<ConfiguracionReservas> =>
  (await api.get<ConfiguracionReservas>("/reservas/configuracion")).data;

export const actualizarConfiguracionReservas = async (d: ConfiguracionReservasEntrada): Promise<ConfiguracionReservas> =>
  (await api.put<ConfiguracionReservas>("/reservas/configuracion", d)).data;

/**
 * IDs de las reservas que impiden un bloqueo (RESERVAS_AFECTADAS). El backend las
 * envía como detalles con campo «reservas»; `getApiErrorDetails` no sirve aquí
 * porque colapsa los detalles por campo.
 */
export const reservasAfectadas = (error: unknown): string[] => {
  if (!isAxiosError(error)) return [];
  const detalles = (error.response?.data as { error?: { details?: { campo: string; mensaje: string }[] } } | undefined)?.error?.details ?? [];
  return detalles.filter((d) => d.campo === "reservas").map((d) => d.mensaje);
};
