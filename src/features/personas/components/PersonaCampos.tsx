import type { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Campo, Select } from "@/shared/components/app/Formulario";
import type { ValoresPersona } from "../validation/persona.schema";

// Valores habituales; el backend admite cualquier texto de hasta 20 caracteres.
const TIPOS_DOCUMENTO = ["DNI", "CE", "PASAPORTE", "RUC"];

/** Campos de una persona (sin contenedor), con el formulario de react-hook-form del que dependen. */
export function CamposPersona({ form, tipoActual }: { form: UseFormReturn<ValoresPersona>; tipoActual?: string | null }) {
  const { errors } = form.formState;
  const r = form.register;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Campo id="nombres" label="Nombres" error={errors.nombres?.message}>
        <Input id="nombres" autoFocus aria-invalid={!!errors.nombres} {...r("nombres")} />
      </Campo>
      <Campo id="apellidos" label="Apellidos" error={errors.apellidos?.message}>
        <Input id="apellidos" aria-invalid={!!errors.apellidos} {...r("apellidos")} />
      </Campo>
      <Campo id="tipo_documento" label="Tipo de documento" error={errors.tipo_documento?.message}>
        <Select id="tipo_documento" {...r("tipo_documento")}>
          <option value="">Sin documento</option>
          {[...new Set([...TIPOS_DOCUMENTO, tipoActual].filter(Boolean))].map((t) => (
            <option key={t} value={t!}>
              {t}
            </option>
          ))}
        </Select>
      </Campo>
      <Campo id="numero_documento" label="Número de documento" error={errors.numero_documento?.message}>
        <Input id="numero_documento" aria-invalid={!!errors.numero_documento} {...r("numero_documento")} />
      </Campo>
      <Campo id="telefono" label="Teléfono" error={errors.telefono?.message}>
        <Input id="telefono" inputMode="tel" {...r("telefono")} />
      </Campo>
      <Campo id="correo" label="Correo" error={errors.correo?.message}>
        <Input id="correo" type="email" aria-invalid={!!errors.correo} {...r("correo")} />
      </Campo>
    </div>
  );
}
