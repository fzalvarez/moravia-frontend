import api from "@/shared/lib/axios";
import type { Area, AreaEntrada, FotoArea } from "../types";

export const clavesAreas = {
  todas: ["areas-comunes"] as const,
  lista: ["areas-comunes", "lista"] as const,
  uno: (id: string) => ["areas-comunes", id] as const,
};

export const listarAreas = async (): Promise<Area[]> => (await api.get<Area[]>("/areas-comunes")).data;

export const obtenerArea = async (id: string): Promise<Area> => (await api.get<Area>(`/areas-comunes/${id}`)).data;

export const crearArea = async (d: AreaEntrada): Promise<Area> => (await api.post<Area>("/areas-comunes", d)).data;

export const actualizarArea = async (id: string, d: AreaEntrada): Promise<Area> =>
  (await api.put<Area>(`/areas-comunes/${id}`, d)).data;

export const subirFotoArea = async (areaId: string, archivo: File): Promise<FotoArea> => {
  const form = new FormData();
  form.append("foto", archivo);
  return (await api.post<FotoArea>(`/areas-comunes/${areaId}/fotos`, form)).data;
};

export const quitarFotoArea = async (areaId: string, fotoId: string): Promise<void> => {
  await api.delete(`/areas-comunes/${areaId}/fotos/${fotoId}`);
};

/** Descarga la fotografía con el token de la sesión y la abre en otra pestaña. */
export const descargarFotoArea = async (f: FotoArea): Promise<void> => {
  const { data } = await api.get<Blob>(`/areas-comunes/fotos/${f.id}/contenido`, { responseType: "blob" });
  const url = URL.createObjectURL(new Blob([data], { type: f.tipo }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.target = "_blank";
  enlace.rel = "noopener";
  enlace.download = f.nombre_archivo;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
