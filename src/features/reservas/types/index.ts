import type { Esquema } from "@/api";
import type { Tono } from "@/shared/components/app/Pagina";

export type Reserva = Esquema<"ReservaSalida">;
export type ReservaEntrada = Esquema<"ReservaEntrada">;
export type ReservaEnNombreEntrada = Esquema<"ReservaEnNombreEntrada">;
export type ReservaCancelarEntrada = Esquema<"ReservaCancelarEntrada">;
export type ReservaDisponibilidad = Esquema<"ReservaDisponibilidadSalida">;
export type ReservaFranja = Esquema<"ReservaFranjaSalida">;
export type Bloqueo = Esquema<"ReservaBloqueoSalida">;
export type BloqueoEntrada = Esquema<"ReservaBloqueoEntrada">;
export type ConfiguracionReservas = Esquema<"ReservaConfiguracionSalida">;
export type ConfiguracionReservasEntrada = Esquema<"ReservaConfiguracionEntrada">;
export type ResumenReservas = Esquema<"ReservaResumenSalida">;

/** Etiquetas de estado. `estado` ya es el derivado: confirmada pasada aparece como completada y pendiente pasada como vencida. */
const ESTADOS: Record<string, { texto: string; tono: Tono }> = {
  pendiente: { texto: "Pendiente", tono: "ambar" },
  confirmada: { texto: "Confirmada", tono: "verde" },
  rechazada: { texto: "Rechazada", tono: "rojo" },
  cancelada: { texto: "Cancelada", tono: "gris" },
  completada: { texto: "Completada", tono: "azul" },
  vencida: { texto: "Vencida", tono: "gris" },
};

export const estadoReserva = (estado: string) => ESTADOS[estado] ?? { texto: estado, tono: "gris" as Tono };

/** Filtros de la bandeja que envía la API (estado guardado). */
export const ESTADOS_FILTRO = ["pendiente", "confirmada", "rechazada", "cancelada"] as const;

/** Largo máximo de un motivo, igual que en la API. */
export const MOTIVO_MAX = 500;

export const RANGOS_CONFIGURACION_RESERVAS = {
  max_activas: { min: 1, max: 10 },
  max_mensuales: { min: 1, max: 30 },
} as const;
