import { z } from "zod";
import { nulo } from "@/shared/lib/formularios";
import { opcional, requerido } from "@/shared/lib/validacion";
import type { PersonaCrear } from "../services/personas.service";

export const esquemaPersona = z
  .object({
    nombres: requerido(100),
    apellidos: requerido(100),
    tipo_documento: opcional(20),
    numero_documento: opcional(30),
    telefono: opcional(30),
    correo: z.union([z.literal(""), z.email("Correo no válido").max(254)]),
  })
  .refine((v) => !v.tipo_documento === !v.numero_documento, { path: ["numero_documento"], message: "Indique tipo y número, o ninguno" });

export type ValoresPersona = z.infer<typeof esquemaPersona>;

export const datosPersona = (v: ValoresPersona): PersonaCrear => ({
  nombres: v.nombres,
  apellidos: v.apellidos,
  tipo_documento: nulo(v.tipo_documento),
  numero_documento: nulo(v.numero_documento),
  telefono: nulo(v.telefono),
  correo: nulo(v.correo),
});
