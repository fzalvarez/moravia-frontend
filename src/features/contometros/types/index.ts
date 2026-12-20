import type { Esquema } from "@/api";
import type { Tono } from "@/shared/components/app/Pagina";

/** Contómetros (spec 017): medidores y lecturas con foto. */
export type Medidor = Esquema<"MedidorSalida">;
export type LecturaMedidor = Esquema<"LecturaMedidorSalida">;

export type EstadoLectura = "propuesta" | "confirmada" | "descartada" | "reemplazada";

const ESTADOS: Record<EstadoLectura, { texto: string; tono: Tono }> = {
  propuesta: { texto: "Por confirmar", tono: "ambar" },
  confirmada: { texto: "Confirmada", tono: "verde" },
  descartada: { texto: "Descartada", tono: "gris" },
  reemplazada: { texto: "Reemplazada", tono: "gris" },
};

export const estadoLectura = (e: string) => ESTADOS[e as EstadoLectura] ?? { texto: e, tono: "gris" as Tono };
