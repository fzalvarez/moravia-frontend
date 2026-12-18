import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorFormulario } from "@/shared/components/app/Formulario";
import { Datos, Encabezado, Etiqueta, Tarjeta } from "@/shared/components/app/Pagina";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { formatFecha, formatFechaHora, hoyLima } from "@/shared/lib/formato";
import { buscarVisita, clavesVisitas, marcarIngreso } from "../services/visitas.service";
import { estadoVisita, type Visita } from "../types";

/** Portería: buscar el código de pase que muestra el visitante y marcar su ingreso (D-110). */
export default function PorteriaPage() {
  const qc = useQueryClient();
  const [codigo, setCodigo] = useState("");
  const [visita, setVisita] = useState<Visita | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enCurso, setEnCurso] = useState(false);

  const buscar = async (e: FormEvent) => {
    e.preventDefault();
    const limpio = codigo.trim().toUpperCase();
    if (!limpio) return;
    setEnCurso(true);
    setError(null);
    setVisita(null);
    try {
      setVisita(await buscarVisita(limpio));
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo buscar el código."));
    } finally {
      setEnCurso(false);
    }
  };

  const ingresar = async () => {
    if (!visita) return;
    setEnCurso(true);
    setError(null);
    try {
      const actualizada = await marcarIngreso(visita.id);
      setVisita(actualizada);
      await qc.invalidateQueries({ queryKey: clavesVisitas.todas });
      toast.success(`Ingreso registrado: ${actualizada.visitante}`);
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo registrar el ingreso."));
    } finally {
      setEnCurso(false);
    }
  };

  const estado = visita ? estadoVisita(visita.estado) : null;
  const puedeIngresar = visita?.estado === "programada" && visita.fecha === hoyLima();

  return (
    <>
      <Encabezado titulo="Portería" descripcion="Ingrese el código de pase que muestra el visitante para validar su ingreso." />

      <Tarjeta className="max-w-xl">
        <form onSubmit={buscar} className="flex gap-3 p-5">
          <Input
            aria-label="Código de pase"
            placeholder="Ej. K7M3QX"
            value={codigo}
            maxLength={6}
            autoFocus
            autoComplete="off"
            className="font-mono text-lg uppercase tracking-[0.3em]"
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          />
          <Button type="submit" disabled={enCurso || codigo.trim().length === 0}>
            Buscar
          </Button>
        </form>
        {error && (
          <div className="px-5 pb-5">
            <ErrorFormulario mensaje={error} />
          </div>
        )}
      </Tarjeta>

      {visita && estado && (
        <Tarjeta
          className="mt-4 max-w-xl"
          titulo={
            <span className="flex items-center gap-2">
              <span className="font-mono tracking-widest">{visita.codigo}</span>
              <Etiqueta tono={estado.tono}>{estado.texto}</Etiqueta>
            </span>
          }
        >
          <div className="p-5">
            <Datos
              items={[
                { label: "Visitante", valor: visita.visitante },
                { label: "Departamento", valor: <span className="font-mono">{visita.departamento_codigo}</span> },
                { label: "Personas", valor: visita.personas },
                { label: "Fecha prevista", valor: formatFecha(visita.fecha) },
                { label: "Registrada por", valor: visita.persona_nombre },
                ...(visita.ingreso_en ? [{ label: "Ingreso", valor: formatFechaHora(visita.ingreso_en) }] : []),
                ...(visita.motivo ? [{ label: "Motivo de anulación", valor: visita.motivo }] : []),
              ]}
            />
            {visita.estado === "programada" && !puedeIngresar && (
              <p className="mt-4 text-sm text-warning-800">La visita está prevista para otra fecha: no se puede registrar el ingreso hoy.</p>
            )}
            {puedeIngresar && (
              <Button className="mt-5 w-full" size="lg" disabled={enCurso} onClick={ingresar}>
                Registrar ingreso
              </Button>
            )}
          </div>
        </Tarjeta>
      )}
    </>
  );
}
