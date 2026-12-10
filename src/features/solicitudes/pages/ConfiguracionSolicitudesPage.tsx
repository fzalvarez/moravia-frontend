import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, ErrorFormulario } from "@/shared/components/app/Formulario";
import { Encabezado, Tarjeta } from "@/shared/components/app/Pagina";
import { ErrorConsulta } from "@/shared/components/app/Tabla";
import { TableStateBlock } from "@/shared/components/TableState";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { actualizarConfiguracion, clavesSolicitudes, obtenerConfiguracion } from "../services/solicitudes.service";
import type { ConfiguracionSolicitudes, ConfiguracionSolicitudesEntrada } from "../types";

type Limite = { campo: keyof ConfiguracionSolicitudesEntrada; label: string; max: number; ayuda: string };

// Rangos de la API (SolicitudConfiguracionEntrada). El backend valida de nuevo.
const LIMITES: Limite[] = [
  { campo: "max_abiertas", label: "Solicitudes abiertas a la vez", max: 50, ayuda: "Entre 1 y 50. Se libera al cerrar una solicitud." },
  { campo: "max_nuevas_24h", label: "Solicitudes nuevas por departamento en 24 horas", max: 50, ayuda: "Entre 1 y 50. Ventana deslizante de 24 horas." },
  { campo: "max_adjuntos_mensaje", label: "Adjuntos por mensaje", max: 10, ayuda: "Entre 1 y 10. PDF, JPEG o PNG, hasta 10 MB cada uno." },
  { campo: "max_mensajes_hora", label: "Mensajes por hora dentro de una solicitud", max: 100, ayuda: "Entre 1 y 100. Límite de envío excesivo dentro de cada solicitud." },
];

/** Límites de solicitudes configurables desde la administración (permiso solicitudes.gestionar). */
export default function ConfiguracionSolicitudesPage() {
  const config = useQuery({ queryKey: clavesSolicitudes.configuracion, queryFn: obtenerConfiguracion });

  return (
    <>
      <Encabezado
        volver={{ to: "/solicitudes", label: "Solicitudes" }}
        titulo="Límites de solicitudes"
        descripcion="Los cambios aplican a lo que se envíe a partir de ahora. Las solicitudes existentes no cambian."
      />
      {config.isPending ? (
        <TableStateBlock variant="loading" />
      ) : config.isError ? (
        <ErrorConsulta error={config.error} />
      ) : (
        <FormularioLimites inicial={config.data} />
      )}
    </>
  );
}

function FormularioLimites({ inicial }: { inicial: ConfiguracionSolicitudes }) {
  const qc = useQueryClient();
  const [valores, setValores] = useState<Record<Limite["campo"], string>>({
    max_abiertas: String(inicial.max_abiertas),
    max_nuevas_24h: String(inicial.max_nuevas_24h),
    max_adjuntos_mensaje: String(inicial.max_adjuntos_mensaje),
    max_mensajes_hora: String(inicial.max_mensajes_hora),
  });
  const [errores, setErrores] = useState<Partial<Record<Limite["campo"], string>>>({});
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const nuevos: Partial<ConfiguracionSolicitudesEntrada> = {};
    const nuevosErrores: Partial<Record<Limite["campo"], string>> = {};
    for (const l of LIMITES) {
      const n = Number(valores[l.campo]);
      if (Number.isInteger(n) && n >= 1 && n <= l.max) {
        nuevos[l.campo] = n;
      } else {
        nuevosErrores[l.campo] = `Debe ser un número entero entre 1 y ${l.max}.`;
      }
    }
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    setGuardando(true);
    try {
      await actualizarConfiguracion(nuevos as ConfiguracionSolicitudesEntrada);
      qc.invalidateQueries({ queryKey: clavesSolicitudes.configuracion });
      toast.success("Límites guardados.");
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudieron guardar los límites."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Tarjeta className="max-w-2xl">
      <form onSubmit={guardar} noValidate className="space-y-5 p-6">
        {LIMITES.map((l) => (
          <Campo key={l.campo} id={l.campo} label={l.label} ayuda={l.ayuda} error={errores[l.campo]}>
            <Input
              id={l.campo}
              type="number"
              inputMode="numeric"
              min={1}
              max={l.max}
              step={1}
              value={valores[l.campo]}
              aria-invalid={!!errores[l.campo]}
              onChange={(e) => setValores((v) => ({ ...v, [l.campo]: e.target.value }))}
            />
          </Campo>
        ))}
        <ErrorFormulario mensaje={error} />
        <div className="flex justify-end">
          <Button type="submit" loading={guardando}>
            Guardar límites
          </Button>
        </div>
      </form>
    </Tarjeta>
  );
}
