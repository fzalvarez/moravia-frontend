import type { Esquema } from "@/api";
import type { Tono } from "@/shared/components/app/Pagina";

/** Votación de asamblea (spec 018). */
export type Votacion = Esquema<"VotacionSalida">;
export type VotacionEntrada = Esquema<"VotacionEntrada">;

const ESTADOS: Record<string, { texto: string; tono: Tono }> = {
  borrador: { texto: "Borrador", tono: "gris" },
  programada: { texto: "Programada", tono: "azul" },
  abierta: { texto: "Abierta", tono: "verde" },
  cerrada: { texto: "Cerrada", tono: "gris" },
  anulada: { texto: "Anulada", tono: "rojo" },
};

export const estadoVotacion = (e: string) => ESTADOS[e] ?? { texto: e, tono: "gris" as Tono };

const DECISIONES: Record<string, string> = {
  aprobada: "Aprobada",
  rechazada: "No aprobada",
  ganadora: "Opción ganadora",
  empate: "Empate: sin opción ganadora",
  sin_votos: "Sin votos",
};

export const textoDecision = (d: string) => DECISIONES[d] ?? d;

export function textoAmbito(v: Pick<Votacion, "ambito" | "torre_nombre" | "piso">): string {
  if (v.ambito === "torre") return `Torre ${v.torre_nombre}`;
  if (v.ambito === "piso") return `Torre ${v.torre_nombre}, piso ${v.piso}`;
  return "Todo el condominio";
}
