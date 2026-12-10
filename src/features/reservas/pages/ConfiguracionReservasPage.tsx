import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, ErrorFormulario } from "@/shared/components/app/Formulario";
import { Encabezado, Tarjeta } from "@/shared/components/app/Pagina";
import { ErrorConsulta } from "@/shared/components/app/Tabla";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { actualizarConfiguracionReservas, clavesReservas, obtenerConfiguracionReservas } from "../services/reservas.service";
import { RANGOS_CONFIGURACION_RESERVAS } from "../types";

type Campos = "max_activas" | "max_mensuales";

/** Límites por departamento (D-096): reservas activas simultáneas y reservas por mes. */
export default function ConfiguracionReservasPage() {
  const config = useQuery({ queryKey: clavesReservas.configuracion, queryFn: obtenerConfiguracionReservas });

  if (config.isError) return <ErrorConsulta error={config.error} />;

  return (
    <>
      <Encabezado
        volver={{ to: "/reservas", label: "Reservas" }}
        titulo="Límites de reserva"
        descripcion="Cuántas reservas puede tener cada departamento. Se aplican también a las reservas que registra la administración."
      />
      {/* La clave cambia con los valores guardados: el formulario vuelve a leerlos. */}
      {config.data && <FormularioConfiguracion key={`${config.data.max_activas}-${config.data.max_mensuales}`} inicial={config.data} />}
    </>
  );
}

function FormularioConfiguracion({ inicial }: { inicial: { max_activas: number; max_mensuales: number } }) {
  const qc = useQueryClient();
  const [activas, setActivas] = useState(String(inicial.max_activas));
  const [mensuales, setMensuales] = useState(String(inicial.max_mensuales));
  const [errores, setErrores] = useState<Partial<Record<Campos, string>>>({});
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validarEntero = (valor: string, rango: { min: number; max: number }) => {
    const n = Number(valor);
    return Number.isInteger(n) && n >= rango.min && n <= rango.max ? null : `Entre ${rango.min} y ${rango.max}.`;
  };

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const nuevos: Partial<Record<Campos, string>> = {};
    const eActivas = validarEntero(activas, RANGOS_CONFIGURACION_RESERVAS.max_activas);
    const eMensuales = validarEntero(mensuales, RANGOS_CONFIGURACION_RESERVAS.max_mensuales);
    if (eActivas) nuevos.max_activas = eActivas;
    if (eMensuales) nuevos.max_mensuales = eMensuales;
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    setGuardando(true);
    try {
      await actualizarConfiguracionReservas({ max_activas: Number(activas), max_mensuales: Number(mensuales) });
      await qc.invalidateQueries({ queryKey: clavesReservas.configuracion });
      toast.success("Límites actualizados.");
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudieron guardar los límites."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Tarjeta titulo="Límites por departamento" className="max-w-2xl">
      <form onSubmit={guardar} noValidate className="space-y-5 p-6">
        <Campo id="max_activas" label="Reservas activas simultáneas" error={errores.max_activas} ayuda="Pendientes o confirmadas que aún no han terminado.">
          <Input id="max_activas" type="number" min={1} max={10} value={activas} aria-invalid={!!errores.max_activas} onChange={(e) => setActivas(e.target.value)} />
        </Campo>
        <Campo id="max_mensuales" label="Reservas por mes" error={errores.max_mensuales} ayuda="Se cuentan por la fecha de la reserva, no por la fecha de registro.">
          <Input id="max_mensuales" type="number" min={1} max={30} value={mensuales} aria-invalid={!!errores.max_mensuales} onChange={(e) => setMensuales(e.target.value)} />
        </Campo>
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
