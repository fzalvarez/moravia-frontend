// Origen de la API (D-142).
// * En <slug>.<base> o <slug>-portal.<base> (VITE_DOMINIO_BASE, por defecto
//   odyssoft.com), la API del mismo condominio: https://<slug>-api.<base>.
//   Así una sola publicación sirve a todos los condominios.
// * Fuera de ese dominio (desarrollo, *.vercel.app), VITE_API_URL. Vacía en
//   desarrollo: el proxy de Vite lleva /api y /health al backend. Sin esquema
//   se asume https.
const DOMINIO_BASE = (import.meta.env.VITE_DOMINIO_BASE ?? "odyssoft.com").trim().toLowerCase();

export function apiDesdeHost(host: string, dominioBase = DOMINIO_BASE): string | null {
  const h = host.trim().toLowerCase().replace(/\.$/, "");
  const sufijo = `.${dominioBase}`;
  if (!dominioBase || !h.endsWith(sufijo)) return null;
  const etiqueta = h.slice(0, -sufijo.length);
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(etiqueta)) return null;
  return `https://${etiqueta.replace(/-portal$/, "")}-api.${dominioBase}`;
}

const valor = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/$/, "");
const configurada = valor && !/^https?:\/\//.test(valor) ? `https://${valor}` : valor;

export const API_URL =
  (typeof window !== "undefined" ? apiDesdeHost(window.location.hostname) : null) ?? configurada;
