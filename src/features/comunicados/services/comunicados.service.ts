import api from "@/shared/lib/axios";
import type {
  ComunicadoDetalle,
  ComunicadoFoto,
  ComunicadoResumen,
  ConfiguracionComunicados,
  ConfiguracionComunicadosEntrada,
  ResumenComunicados,
  Suspension,
  SuspensionEntrada,
} from "../types";

export type FiltroComunicados = { estado?: string; torre_id?: string };
export type FiltroSuspensiones = { activas?: boolean };

/** Quita los filtros vacíos para no enviarlos. */
const limpio = (f: object) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== ""));

export const clavesComunicados = {
  todas: ["comunicados"] as const,
  lista: (f: FiltroComunicados) => ["comunicados", "lista", f] as const,
  uno: (id: string) => ["comunicados", id] as const,
  resumen: ["comunicados", "resumen"] as const,
  suspensiones: (f: FiltroSuspensiones) => ["comunicados", "suspensiones", f] as const,
  configuracion: ["comunicados", "configuracion"] as const,
};

export const listarComunicados = async (f: FiltroComunicados): Promise<ComunicadoResumen[]> =>
  (await api.get<ComunicadoResumen[]>("/comunicados", { params: limpio(f) })).data;

export const obtenerComunicado = async (id: string): Promise<ComunicadoDetalle> =>
  (await api.get<ComunicadoDetalle>(`/comunicados/${id}`)).data;

export const resumenComunicados = async (): Promise<ResumenComunicados> =>
  (await api.get<ResumenComunicados>("/comunicados/resumen")).data;

export const aprobarComunicado = async (id: string): Promise<ComunicadoDetalle> =>
  (await api.post<ComunicadoDetalle>(`/comunicados/${id}/aprobar`)).data;

export const rechazarComunicado = async (id: string, motivo: string): Promise<ComunicadoDetalle> =>
  (await api.post<ComunicadoDetalle>(`/comunicados/${id}/rechazar`, { motivo })).data;

export const retirarComunicado = async (id: string, motivo: string): Promise<ComunicadoDetalle> =>
  (await api.post<ComunicadoDetalle>(`/comunicados/${id}/retirar`, { motivo })).data;

export const listarSuspensiones = async (f: FiltroSuspensiones): Promise<Suspension[]> =>
  (await api.get<Suspension[]>("/comunicados/suspensiones", { params: limpio(f) })).data;

export const suspenderDepartamento = async (d: SuspensionEntrada): Promise<Suspension> =>
  (await api.post<Suspension>("/comunicados/suspensiones", d)).data;

export const levantarSuspension = async (id: string): Promise<Suspension> =>
  (await api.post<Suspension>(`/comunicados/suspensiones/${id}/levantar`)).data;

export const obtenerConfiguracionComunicados = async (): Promise<ConfiguracionComunicados> =>
  (await api.get<ConfiguracionComunicados>("/comunicados/configuracion")).data;

export const actualizarConfiguracionComunicados = async (d: ConfiguracionComunicadosEntrada): Promise<ConfiguracionComunicados> =>
  (await api.put<ConfiguracionComunicados>("/comunicados/configuracion", d)).data;

/** Descarga la fotografía con el token de la sesión y la abre en otra pestaña. */
export const descargarFoto = async (f: ComunicadoFoto): Promise<void> => {
  const { data } = await api.get<Blob>(`/comunicados/fotos/${f.id}/contenido`, { responseType: "blob" });
  const url = URL.createObjectURL(new Blob([data], { type: f.tipo_contenido }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.target = "_blank";
  enlace.rel = "noopener";
  enlace.download = f.nombre_archivo;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
