import api from "@/shared/lib/axios";
import type {
  AdjuntoSolicitud,
  ConfiguracionSolicitudes,
  ConfiguracionSolicitudesEntrada,
  GestionIncidencia,
  MensajeSolicitud,
  Responsable,
  ResumenSolicitudes,
  SolicitudDetalle,
  SolicitudResumen,
} from "../types";

export type FiltroSolicitudes = { estado?: string; categoria?: string; prioridad?: string; responsable_usuario_id?: string };

/** Quita los filtros vacíos para no enviarlos. */
const limpio = (f: object) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== ""));

export const clavesSolicitudes = {
  todas: ["solicitudes"] as const,
  lista: (f: FiltroSolicitudes) => ["solicitudes", "lista", f] as const,
  uno: (id: string) => ["solicitudes", id] as const,
  resumen: ["solicitudes", "resumen"] as const,
  configuracion: ["solicitudes", "configuracion"] as const,
  responsables: ["solicitudes", "responsables"] as const,
};

export const listarSolicitudes = async (f: FiltroSolicitudes): Promise<SolicitudResumen[]> =>
  (await api.get<SolicitudResumen[]>("/solicitudes", { params: limpio(f) })).data;

export const obtenerSolicitud = async (id: string): Promise<SolicitudDetalle> =>
  (await api.get<SolicitudDetalle>(`/solicitudes/${id}`)).data;

export const marcarLeida = async (id: string): Promise<SolicitudDetalle> =>
  (await api.post<SolicitudDetalle>(`/solicitudes/${id}/leido`)).data;

export const marcarEnAtencion = async (id: string): Promise<SolicitudDetalle> =>
  (await api.post<SolicitudDetalle>(`/solicitudes/${id}/en-atencion`)).data;

export const cerrarSolicitud = async (id: string): Promise<SolicitudDetalle> =>
  (await api.post<SolicitudDetalle>(`/solicitudes/${id}/cerrar`)).data;

/** Prioridad y responsable de una incidencia: solo cambia lo enviado; null lo quita (D-122). */
export const gestionarIncidencia = async (id: string, d: GestionIncidencia): Promise<SolicitudDetalle> =>
  (await api.patch<SolicitudDetalle>(`/solicitudes/${id}/incidencia`, d)).data;

/** Personal activo que puede ser responsable de una incidencia (D-131). */
export const listarResponsables = async (): Promise<Responsable[]> =>
  (await api.get<Responsable[]>("/solicitudes/responsables")).data;

export const resumenSolicitudes = async (): Promise<ResumenSolicitudes> =>
  (await api.get<ResumenSolicitudes>("/solicitudes/resumen")).data;

export type RespuestaSolicitud = { cuerpo: string; archivos: File[]; clave_idempotencia: string };

/** Respuesta como administración: multipart, con clave de idempotencia (D-043). */
export const responderSolicitud = async (id: string, d: RespuestaSolicitud): Promise<MensajeSolicitud> => {
  const form = new FormData();
  form.append("cuerpo", d.cuerpo);
  form.append("clave_idempotencia", d.clave_idempotencia);
  d.archivos.forEach((archivo) => form.append("archivos", archivo));
  return (await api.post<MensajeSolicitud>(`/solicitudes/${id}/mensajes`, form)).data;
};

export const obtenerConfiguracion = async (): Promise<ConfiguracionSolicitudes> =>
  (await api.get<ConfiguracionSolicitudes>("/solicitudes/configuracion")).data;

export const actualizarConfiguracion = async (d: ConfiguracionSolicitudesEntrada): Promise<ConfiguracionSolicitudes> =>
  (await api.put<ConfiguracionSolicitudes>("/solicitudes/configuracion", d)).data;

/** Descarga el adjunto con el token de la sesión y lo abre en otra pestaña. */
export const descargarAdjunto = async (a: AdjuntoSolicitud): Promise<void> => {
  const { data } = await api.get<Blob>(`/solicitudes/adjuntos/${a.id}/contenido`, { responseType: "blob" });
  const url = URL.createObjectURL(new Blob([data], { type: a.tipo_contenido }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.target = "_blank";
  enlace.rel = "noopener";
  enlace.download = a.nombre_archivo;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
