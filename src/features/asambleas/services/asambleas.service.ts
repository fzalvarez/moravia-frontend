import api from "@/shared/lib/axios";
import type { Votacion, VotacionEntrada } from "../types";

export const clavesVotaciones = { todas: ["votaciones"] as const };

export const listarVotaciones = async (): Promise<Votacion[]> => (await api.get<Votacion[]>("/votaciones")).data;

export const crearVotacion = async (d: VotacionEntrada): Promise<Votacion> => (await api.post<Votacion>("/votaciones", d)).data;

export const actualizarVotacion = async (id: string, d: VotacionEntrada): Promise<Votacion> =>
  (await api.put<Votacion>(`/votaciones/${id}`, d)).data;

export const publicarVotacion = async (id: string): Promise<Votacion> => (await api.post<Votacion>(`/votaciones/${id}/publicar`)).data;

export const anularVotacion = async (id: string, motivo: string): Promise<Votacion> =>
  (await api.post<Votacion>(`/votaciones/${id}/anular`, { motivo })).data;

/** "YYYY-MM-DDTHH:mm" de un input local, interpretado en Lima (UTC-5, D-059). */
export const deLima = (local: string) => `${local}:00-05:00`;

/** ISO a "YYYY-MM-DDTHH:mm" en hora de Lima, para un input datetime-local. */
export const aLima = (iso: string) => new Date(new Date(iso).getTime() - 5 * 3600_000).toISOString().slice(0, 16);
