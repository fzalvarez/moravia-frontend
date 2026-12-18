import type { Tono } from "@/shared/components/app/Pagina";

/** Visita anunciada por un departamento (spec 012, contracts/visitas-api.md). */
export type Visita = {
  id: string;
  departamento_id: string;
  departamento_codigo: string;
  persona_id: string;
  persona_nombre: string;
  visitante: string;
  fecha: string;
  personas: number;
  codigo: string;
  estado: EstadoVisita;
  ingreso_en: string | null;
  anulada_en: string | null;
  anulada_por: "departamento" | "administracion" | null;
  motivo: string | null;
  creada_en: string;
};

export type EstadoVisita = "programada" | "ingresada" | "anulada" | "vencida";

export const ESTADOS_VISITA: EstadoVisita[] = ["programada", "ingresada", "anulada", "vencida"];

const ESTADOS: Record<EstadoVisita, { texto: string; tono: Tono }> = {
  programada: { texto: "Programada", tono: "azul" },
  ingresada: { texto: "Ingresó", tono: "verde" },
  anulada: { texto: "Anulada", tono: "gris" },
  vencida: { texto: "Vencida", tono: "ambar" },
};

export const estadoVisita = (e: EstadoVisita) => ESTADOS[e];
