import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseFormReturn } from "react-hook-form";
import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, Select } from "@/shared/components/app/Formulario";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { clavesPersonas, consultarDni } from "../services/personas.service";
import type { ValoresPersona } from "../validation/persona.schema";

// Valores habituales; el backend admite cualquier texto de hasta 20 caracteres.
const TIPOS_DOCUMENTO = ["DNI", "CE", "PASAPORTE", "RUC"];

const PATRON_DNI = /^[0-9]{8}$/;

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
      <CampoNumeroDocumento form={form} />
      <Campo id="telefono" label="Teléfono" error={errors.telefono?.message}>
        <Input id="telefono" inputMode="tel" {...r("telefono")} />
      </Campo>
      <Campo id="correo" label="Correo" error={errors.correo?.message}>
        <Input id="correo" type="email" aria-invalid={!!errors.correo} {...r("correo")} />
      </Campo>
    </div>
  );
}

/**
 * Número de documento. Con tipo DNI muestra «Consultar DNI», que completa nombres y apellidos.
 * Un mismo DNI se consulta una vez: la respuesta queda en la caché del cliente mientras la app está abierta.
 * Si la consulta falla, el registro manual sigue disponible.
 */
function CampoNumeroDocumento({ form }: { form: UseFormReturn<ValoresPersona> }) {
  const qc = useQueryClient();
  const [mensaje, setMensaje] = useState<string | null>(null);
  const tipo = form.watch("tipo_documento");
  const numero = (form.watch("numero_documento") ?? "").trim();
  const error = form.formState.errors.numero_documento?.message;
  const esDni = tipo === "DNI";
  const valido = PATRON_DNI.test(numero);

  const consulta = useMutation({
    mutationFn: (dni: string) =>
      qc.fetchQuery({
        queryKey: clavesPersonas.dni(dni),
        queryFn: () => consultarDni(dni),
        staleTime: Infinity,
        retry: false,
      }),
    onMutate: () => setMensaje(null),
    onSuccess: (datos) => {
      form.setValue("nombres", datos.nombres, { shouldDirty: true, shouldValidate: true });
      form.setValue("apellidos", datos.apellidos, { shouldDirty: true, shouldValidate: true });
    },
    onError: (e) => setMensaje(getApiErrorMessage(e, "No se pudo consultar el DNI. Puede registrar los datos a mano.")),
  });

  return (
    <Campo
      id="numero_documento"
      label="Número de documento"
      error={error}
      ayuda={esDni && !valido && numero ? "El DNI tiene 8 dígitos." : undefined}
    >
      <div className="flex gap-2">
        <Input id="numero_documento" aria-invalid={!!error} {...form.register("numero_documento")} />
        {esDni && (
          <Button
            type="button"
            variant="outline"
            className="shrink-0 gap-1.5"
            disabled={!valido || consulta.isPending}
            loading={consulta.isPending}
            onClick={() => consulta.mutate(numero)}
          >
            <SearchIcon className="size-4" />
            Consultar DNI
          </Button>
        )}
      </div>
      {mensaje && <p className="text-[13px] text-error-600">{mensaje}</p>}
    </Campo>
  );
}
