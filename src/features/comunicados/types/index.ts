import type { Esquema } from "@/api";
import type { Tono } from "@/shared/components/app/Pagina";

export type ComunicadoResumen = Esquema<"ComunicadoResumen">;
export type ComunicadoDetalle = Esquema<"ComunicadoDetalle">;
export type ComunicadoFoto = Esquema<"ComunicadoFotoSalida">;
export type ResumenComunicados = Esquema<"ComunicadoResumenSalida">;
export type ConfiguracionComunicados = Esquema<"ComunicadoConfiguracionSalida">;
export type ConfiguracionComunicadosEntrada = Esquema<"ComunicadoConfiguracionEntrada">;
export type Suspension = Esquema<"SuspensionSalida">;
export type SuspensionEntrada = Esquema<"SuspensionEntrada">;

// Filtros de la bandeja. «vencido» no es un estado en la base: es un publicado con la vigencia pasada.
export const ESTADOS = ["pendiente", "publicado", "vencido", "rechazado", "retirado"] as const;
export type Estado = (typeof ESTADOS)[number];

const NOMBRE_ESTADO: Record<Estado, string> = {
  pendiente: "Pendiente",
  publicado: "Publicado",
  vencido: "Vencido",
  rechazado: "Rechazado",
  retirado: "Retirado",
};

const TONO_ESTADO: Record<Estado, Tono> = {
  pendiente: "ambar",
  publicado: "verde",
  vencido: "gris",
  rechazado: "rojo",
  retirado: "gris",
};

/** Estado que se muestra: un publicado con la vigencia pasada aparece como vencido. */
export const estadoVisible = (c: { estado: string; vencido: boolean }): string => (c.vencido ? "vencido" : c.estado);
export const nombreEstado = (e: string) => NOMBRE_ESTADO[e as Estado] ?? e;
export const tonoEstado = (e: string): Tono => TONO_ESTADO[e as Estado] ?? "gris";

/** Una suspensión es activa si no se levantó y su fecha de fin (inclusive) no ha pasado. */
export const estadoSuspension = (s: Suspension): { texto: string; tono: Tono } => {
  if (s.levantada_en) return { texto: "Levantada", tono: "gris" };
  if (s.activa) return { texto: "Activa", tono: "rojo" };
  return { texto: "Vencida", tono: "gris" };
};

// Rangos de la API (ComunicadoConfiguracionEntrada). El backend valida de nuevo.
export const RANGOS_CONFIGURACION = {
  max_24h: { min: 1, max: 50 },
  max_vigentes: { min: 1, max: 50 },
  max_fotos: { min: 1, max: 10 },
  vigencia_dias: { min: 1, max: 90 },
} as const;

/** Largo máximo de un motivo (rechazo, retiro, suspensión), igual que en la API. */
export const MOTIVO_MAX = 500;
