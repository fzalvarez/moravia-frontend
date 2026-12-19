import type { Tono } from "@/shared/components/app/Pagina";

/** Paquete recibido en portería (spec 013, contracts/paqueteria-api.md). */
export type Paquete = {
  id: string;
  departamento_id: string;
  departamento_codigo: string;
  remitente: string | null;
  descripcion: string | null;
  estado: EstadoPaquete;
  recibido_en: string;
  entregado_en: string | null;
  entregado_a: string | null;
};

export type EstadoPaquete = "pendiente" | "entregado";

const ESTADOS: Record<EstadoPaquete, { texto: string; tono: Tono }> = {
  pendiente: { texto: "Pendiente", tono: "ambar" },
  entregado: { texto: "Entregado", tono: "verde" },
};

export const estadoPaquete = (e: EstadoPaquete) => ESTADOS[e];
