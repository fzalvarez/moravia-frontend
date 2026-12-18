/**
 * MAQUETA: adjuntos de avisos (imagen o último recibo de mantenimiento).
 * El backend aún no soporta adjuntos: no se envían ni persisten. Se guardan solo en memoria
 * (se pierden al recargar) para poder mostrar el resultado en la lista. Retirar al integrar el backend.
 */
export type AdjuntoAviso =
  | { tipo: "imagen"; nombre: string; url: string }
  | { tipo: "recibo"; periodo: string };

const adjuntos = new Map<string, AdjuntoAviso>();

export const guardarAdjuntoMaqueta = (avisoId: string, a: AdjuntoAviso) => void adjuntos.set(avisoId, a);
export const obtenerAdjuntoMaqueta = (avisoId: string) => adjuntos.get(avisoId);

/** Periodo del último recibo emitido (maqueta: el mes anterior). */
export function periodoUltimoReciboMaqueta(hoy = new Date()): string {
  const d = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
  const texto = d.toLocaleDateString("es-PE", { month: "long", year: "numeric" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export const MAX_IMAGEN_MB = 5;
export const TIPOS_IMAGEN = ["image/png", "image/jpeg", "image/webp"];
