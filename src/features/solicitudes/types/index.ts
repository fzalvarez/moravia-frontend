import type { Esquema } from "@/api";
import type { Tono } from "@/shared/components/app/Pagina";

export type SolicitudResumen = Esquema<"SolicitudResumen">;
export type SolicitudDetalle = Esquema<"SolicitudDetalle">;
export type MensajeSolicitud = Esquema<"SolicitudMensajeSalida">;
export type AdjuntoSolicitud = Esquema<"SolicitudAdjuntoSalida">;
export type ConfiguracionSolicitudes = Esquema<"SolicitudConfiguracionSalida">;
export type ConfiguracionSolicitudesEntrada = Esquema<"SolicitudConfiguracionEntrada">;
export type ResumenSolicitudes = Esquema<"SolicitudResumenSalida">;
export type Responsable = Esquema<"ResponsableSalida">;
export type GestionIncidencia = Esquema<"GestionIncidenciaEntrada">;

// El backend devuelve `categoria` y `estado` como texto; estos son sus valores válidos.
export const CATEGORIAS = ["reclamo", "solicitud", "incidencia", "consulta", "sugerencia"] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const ESTADOS = ["recibida", "en_atencion", "respondida", "cerrada"] as const;
export type Estado = (typeof ESTADOS)[number];

const NOMBRE_CATEGORIA: Record<Categoria, string> = {
  reclamo: "Reclamo",
  solicitud: "Solicitud",
  incidencia: "Incidencia",
  consulta: "Consulta",
  sugerencia: "Sugerencia",
};

const NOMBRE_ESTADO: Record<Estado, string> = {
  recibida: "Recibida",
  en_atencion: "En atención",
  respondida: "Respondida",
  cerrada: "Cerrada",
};

const TONO_ESTADO: Record<Estado, Tono> = {
  recibida: "azul",
  en_atencion: "ambar",
  respondida: "verde",
  cerrada: "gris",
};

export const nombreCategoria = (c: string) => NOMBRE_CATEGORIA[c as Categoria] ?? c;
export const nombreEstado = (e: string) => NOMBRE_ESTADO[e as Estado] ?? e;
export const tonoEstado = (e: string): Tono => TONO_ESTADO[e as Estado] ?? "gris";

/** Tamaño máximo de cada adjunto (D-044 y especificación 009). */
export const TAMANO_MAX_ADJUNTO = 10 * 1024 * 1024;
export const TIPOS_ADJUNTO = "application/pdf,image/jpeg,image/png";

// Prioridad opcional de una incidencia (D-112, D-122). Solo la ve la administración (D-131).
export const PRIORIDADES = ["critica", "media", "baja"] as const;
export type Prioridad = (typeof PRIORIDADES)[number];

const NOMBRE_PRIORIDAD: Record<Prioridad, string> = { critica: "Crítica", media: "Media", baja: "Baja" };
const TONO_PRIORIDAD: Record<Prioridad, Tono> = { critica: "rojo", media: "ambar", baja: "gris" };

export const nombrePrioridad = (p: string) => NOMBRE_PRIORIDAD[p as Prioridad] ?? p;
export const tonoPrioridad = (p: string): Tono => TONO_PRIORIDAD[p as Prioridad] ?? "gris";
