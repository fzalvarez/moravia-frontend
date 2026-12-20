import api from "@/shared/lib/axios";
import type { LecturaMedidor, Medidor } from "../types";

export type FiltroLecturas = { periodo_id?: string; estado?: string; departamento_id?: string };
export type MedidorNuevo = { departamento_id: string; concepto_id: string; lectura_inicial: string; numero_serie?: string };
export type LecturaNueva = {
  medidor_id: string;
  periodo_id: string;
  origen: "manual" | "foto";
  valor?: string;
  foto: File;
  clave_idempotencia: string;
};

const limpio = (f: object) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== ""));

export const clavesContometros = {
  todas: ["contometros"] as const,
  medidores: (inactivos: boolean) => ["contometros", "medidores", inactivos] as const,
  lecturas: (f: FiltroLecturas) => ["contometros", "lecturas", f] as const,
};

export const listarMedidores = async (incluir_inactivos = false): Promise<Medidor[]> =>
  (await api.get<Medidor[]>("/medidores", { params: { incluir_inactivos } })).data;

export const crearMedidor = async (d: MedidorNuevo): Promise<Medidor> => (await api.post<Medidor>("/medidores", d)).data;

export const actualizarMedidor = async (id: string, numero_serie: string | null): Promise<Medidor> =>
  (await api.patch<Medidor>(`/medidores/${id}`, { numero_serie })).data;

export const desactivarMedidor = async (id: string): Promise<Medidor> => (await api.post<Medidor>(`/medidores/${id}/desactivar`)).data;

export const listarLecturas = async (f: FiltroLecturas): Promise<LecturaMedidor[]> =>
  (await api.get<LecturaMedidor[]>("/lecturas-medidor", { params: limpio(f) })).data;

export const registrarLectura = async (d: LecturaNueva): Promise<LecturaMedidor> => {
  const form = new FormData();
  form.append("medidor_id", d.medidor_id);
  form.append("periodo_id", d.periodo_id);
  form.append("origen", d.origen);
  form.append("clave_idempotencia", d.clave_idempotencia);
  if (d.valor) form.append("valor", d.valor);
  form.append("foto", d.foto);
  return (await api.post<LecturaMedidor>("/lecturas-medidor", form)).data;
};

export const confirmarLectura = async (id: string, valor: string): Promise<LecturaMedidor> =>
  (await api.post<LecturaMedidor>(`/lecturas-medidor/${id}/confirmar`, { valor })).data;

export const descartarLectura = async (id: string): Promise<LecturaMedidor> =>
  (await api.post<LecturaMedidor>(`/lecturas-medidor/${id}/descartar`)).data;

/** La foto de la lectura como URL local (se descarga con el token de la sesión). */
export const urlFotoLectura = async (id: string): Promise<string> => {
  const { data } = await api.get<Blob>(`/lecturas-medidor/${id}/foto`, { responseType: "blob" });
  return URL.createObjectURL(data);
};
