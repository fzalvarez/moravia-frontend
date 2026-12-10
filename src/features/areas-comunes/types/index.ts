import type { Esquema } from "@/api";
import type { Tono } from "@/shared/components/app/Pagina";

export type Area = Esquema<"AreaSalida">;
export type AreaEntrada = Esquema<"AreaEntrada">;
export type AreaHorarioEntrada = Esquema<"AreaHorarioEntrada">;
export type FotoArea = Esquema<"FotoAreaSalida">;

/** Días de la semana: el índice coincide con `dia_semana` de la API (0 = lunes). */
export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;

export const ESTADOS_OPERATIVOS: Record<string, { texto: string; tono: Tono }> = {
  activa: { texto: "Activa", tono: "verde" },
  en_mantenimiento: { texto: "En mantenimiento", tono: "ambar" },
  fuera_de_servicio: { texto: "Fuera de servicio", tono: "rojo" },
};

export const ALCANCES: Record<string, string> = {
  condominio: "Condominio",
  torre: "Torre",
};

export const APROBACIONES: Record<string, string> = {
  automatica: "Automática",
  manual: "Manual",
};

/** Rangos que valida la API (AreaEntrada). El backend valida de nuevo. */
export const RANGOS_AREA = {
  capacidad: { min: 1, max: 500 },
  plazo_cancelacion_horas: { min: 1, max: 168 },
  duracion: { min: 30, max: 480 },
} as const;

/** Hora «HH:MM» a partir de «HH:MM:SS» (la API devuelve segundos). */
export const hora = (t: string) => t.slice(0, 5);
