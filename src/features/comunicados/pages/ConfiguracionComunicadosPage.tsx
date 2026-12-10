import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Campo, ErrorFormulario } from "@/shared/components/app/Formulario";
import { Encabezado, Tarjeta } from "@/shared/components/app/Pagina";
import { ErrorConsulta } from "@/shared/components/app/Tabla";
import { TableStateBlock } from "@/shared/components/TableState";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { actualizarConfiguracionComunicados, clavesComunicados, obtenerConfiguracionComunicados } from "../services/comunicados.service";
import { RANGOS_CONFIGURACION, type ConfiguracionComunicados, type ConfiguracionComunicadosEntrada } from "../types";

type Numerico = keyof typeof RANGOS_CONFIGURACION;

const CAMPOS: { campo: Numerico; label: string; ayuda: string }[] = [
  { campo: "max_24h", label: "Comunicados por departamento en 24 horas", ayuda: "Entre 1 y 50. Cuentan también los retirados y los vencidos." },
  { campo: "max_vigentes", label: "Comunicados vigentes a la vez por departamento", ayuda: "Entre 1 y 50. Cuentan los pendientes de aprobación." },
  { campo: "max_fotos", label: "Fotografías por comunicado", ayuda: "Entre 1 y 10. JPEG o PNG, hasta 10 MB cada una." },
  { campo: "vigencia_dias", label: "Vigencia por defecto (días)", ayuda: "Entre 1 y 90. Se fija al publicar; cambiarla no altera lo ya publicado." },
];

/** Límites, vigencia y aprobación previa de comunicados (permiso comunicados.moderar). */
export default function ConfiguracionComunicadosPage() {
  const config = useQuery({ queryKey: clavesComunicados.configuracion, queryFn: obtenerConfiguracionComunicados });

  return (
    <>
      <Encabezado
        volver={{ to: "/comunicados", label: "Comunicados" }}
        titulo="Límites de comunicados"
        descripcion="Los cambios aplican a lo que se publique a partir de ahora. Los comunicados existentes no cambian."
      />
      {config.isPending ? (
        <TableStateBlock variant="loading" />
      ) : config.isError ? (
        <ErrorConsulta error={config.error} />
      ) : (
        <FormularioConfiguracion inicial={config.data} />
      )}
    </>
  );
}

function FormularioConfiguracion({ inicial }: { inicial: ConfiguracionComunicados }) {
  const qc = useQueryClient();
  const [valores, setValores] = useState<Record<Numerico, string>>({
    max_24h: String(inicial.max_24h),
    max_vigentes: String(inicial.max_vigentes),
    max_fotos: String(inicial.max_fotos),
    vigencia_dias: String(inicial.vigencia_dias),
  });
  const [aprobacion, setAprobacion] = useState(inicial.requiere_aprobacion);
  const [errores, setErrores] = useState<Partial<Record<Numerico, string>>>({});
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const numeros = {} as Record<Numerico, number>;
    const nuevosErrores: Partial<Record<Numerico, string>> = {};
    for (const { campo } of CAMPOS) {
      const { min, max } = RANGOS_CONFIGURACION[campo];
      const n = Number(valores[campo]);
      if (Number.isInteger(n) && n >= min && n <= max) {
        numeros[campo] = n;
      } else {
        nuevosErrores[campo] = `Debe ser un número entero entre ${min} y ${max}.`;
      }
    }
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    setGuardando(true);
    try {
      // El PUT reemplaza la configuración completa: se envían los cinco valores.
      const entrada: ConfiguracionComunicadosEntrada = { ...numeros, requiere_aprobacion: aprobacion };
      await actualizarConfiguracionComunicados(entrada);
      qc.invalidateQueries({ queryKey: clavesComunicados.configuracion });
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
        {CAMPOS.map(({ campo, label, ayuda }) => {
          const { min, max } = RANGOS_CONFIGURACION[campo];
          return (
            <Campo key={campo} id={campo} label={label} ayuda={ayuda} error={errores[campo]}>
              <Input
                id={campo}
                type="number"
                inputMode="numeric"
                min={min}
                max={max}
                step={1}
                value={valores[campo]}
                aria-invalid={!!errores[campo]}
                onChange={(e) => setValores((v) => ({ ...v, [campo]: e.target.value }))}
              />
            </Campo>
          );
        })}
        <label className="flex items-start gap-3 text-sm text-gray-800">
          <Checkbox checked={aprobacion} onCheckedChange={(v) => setAprobacion(!!v)} className="mt-0.5" />
          <span>
            Exigir aprobación previa
            <span className="block text-xs text-gray-500">
              Los comunicados quedan pendientes hasta que la administración los aprueba. Sin esta opción, se publican directamente y se moderan después.
            </span>
          </span>
        </label>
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
