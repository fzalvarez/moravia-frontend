import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Confirmar } from "@/shared/components/app/Dialogos";
import { Campo, ErrorFormulario, Textarea } from "@/shared/components/app/Formulario";
import { Etiqueta, Tarjeta } from "@/shared/components/app/Pagina";
import { Tabla, type Columna } from "@/shared/components/app/Tabla";
import { formatFecha, hoyLima } from "@/shared/lib/formato";
import { getApiErrorCode, getApiErrorMessage } from "@/shared/lib/http-error";
import { clavesReservas, crearBloqueo, levantarBloqueo, listarBloqueos, reservasAfectadas } from "@/features/reservas/services/reservas.service";
import { MOTIVO_MAX, type Bloqueo } from "@/features/reservas/types";
import { hora } from "../types";

type Campos = "fecha" | "inicio" | "fin" | "motivo";

/** Bloqueos administrativos de un área (D-099): impiden reservar la franja y exigen cancelar cada reserva afectada con motivo. */
export function AreaBloqueos({ areaId }: { areaId: string }) {
  const qc = useQueryClient();
  const [levantar, setLevantar] = useState<Bloqueo | null>(null);
  const bloqueos = useQuery({ queryKey: clavesReservas.bloqueos(areaId), queryFn: () => listarBloqueos(areaId) });

  const refrescar = () => qc.invalidateQueries({ queryKey: clavesReservas.todas });

  const columnas: Columna<Bloqueo>[] = [
    { titulo: "Fecha", celda: (b) => <span className="whitespace-nowrap">{formatFecha(b.fecha)}</span> },
    { titulo: "Horario", celda: (b) => <span className="whitespace-nowrap">{hora(b.hora_inicio)} – {hora(b.hora_fin)}</span> },
    { titulo: "Motivo", celda: (b) => <span className="block max-w-xs truncate">{b.motivo}</span> },
    {
      titulo: "Estado",
      celda: (b) => (b.levantado_en ? <Etiqueta tono="gris">Levantado</Etiqueta> : <Etiqueta tono="rojo">Activo</Etiqueta>),
    },
    {
      titulo: "",
      className: "text-right",
      celda: (b) =>
        b.levantado_en ? null : (
          <Button variant="outline" size="sm" onClick={() => setLevantar(b)}>
            Levantar
          </Button>
        ),
    },
  ];

  return (
    <Tarjeta titulo="Bloqueos" className="max-w-3xl">
      <div className="space-y-5 p-5">
        <p className="text-[13px] text-gray-500">
          Un bloqueo impide reservar la franja. Si hay reservas en esa franja, cada una debe cancelarse por separado, con su motivo.
        </p>
        <div className="rounded-xl border border-gray-100">
          <Tabla
            columnas={columnas}
            filas={bloqueos.data}
            clave={(b) => b.id}
            cargando={bloqueos.isPending}
            error={bloqueos.isError ? bloqueos.error : undefined}
            vacio="No hay bloqueos para esta área."
          />
        </div>

        <FormularioBloqueo areaId={areaId} onCreado={refrescar} />
      </div>

      <Confirmar
        abierto={levantar !== null}
        onCerrar={() => setLevantar(null)}
        titulo="Levantar bloqueo"
        descripcion={levantar ? `La franja del ${formatFecha(levantar.fecha)} volverá a estar disponible para reservas.` : ""}
        confirmar="Levantar"
        onConfirmar={async () => {
          if (!levantar) return;
          await levantarBloqueo(levantar.id);
          await refrescar();
          setLevantar(null);
          toast.success("Bloqueo levantado.");
        }}
      />
    </Tarjeta>
  );
}

function FormularioBloqueo({ areaId, onCreado }: { areaId: string; onCreado: () => void }) {
  const [fecha, setFecha] = useState("");
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [motivo, setMotivo] = useState("");
  const [errores, setErrores] = useState<Partial<Record<Campos, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [afectadas, setAfectadas] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setAfectadas([]);
    const nuevos: Partial<Record<Campos, string>> = {};
    if (!fecha) nuevos.fecha = "Indique la fecha.";
    else if (fecha < hoyLima()) nuevos.fecha = "La fecha no puede ser anterior a hoy.";
    if (!inicio) nuevos.inicio = "Indique la hora de inicio.";
    if (!fin) nuevos.fin = "Indique la hora de fin.";
    else if (inicio && fin <= inicio) nuevos.fin = "La hora de fin debe ser posterior al inicio.";
    if (!motivo.trim()) nuevos.motivo = "Indique el motivo.";
    else if (motivo.trim().length > MOTIVO_MAX) nuevos.motivo = `Máximo ${MOTIVO_MAX} caracteres.`;
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    setGuardando(true);
    try {
      await crearBloqueo(areaId, { fecha, hora_inicio: inicio, hora_fin: fin, motivo: motivo.trim() });
      setFecha("");
      setInicio("");
      setFin("");
      setMotivo("");
      onCreado();
      toast.success("Bloqueo creado.");
    } catch (err) {
      if (getApiErrorCode(err) === "RESERVAS_AFECTADAS") setAfectadas(reservasAfectadas(err));
      setError(getApiErrorMessage(err, "No se pudo crear el bloqueo."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={guardar} noValidate className="space-y-4 rounded-xl border border-gray-100 p-4">
      <p className="text-sm font-semibold text-gray-800">Nuevo bloqueo</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo id="bloqueo-fecha" label="Fecha" error={errores.fecha}>
          <Input id="bloqueo-fecha" type="date" min={hoyLima()} value={fecha} aria-invalid={!!errores.fecha} onChange={(e) => setFecha(e.target.value)} />
        </Campo>
        <Campo id="bloqueo-inicio" label="Desde" error={errores.inicio}>
          <Input id="bloqueo-inicio" type="time" step={1800} value={inicio} aria-invalid={!!errores.inicio} onChange={(e) => setInicio(e.target.value)} />
        </Campo>
        <Campo id="bloqueo-fin" label="Hasta" error={errores.fin}>
          <Input id="bloqueo-fin" type="time" step={1800} value={fin} aria-invalid={!!errores.fin} onChange={(e) => setFin(e.target.value)} />
        </Campo>
      </div>
      <Campo id="bloqueo-motivo" label="Motivo" error={errores.motivo} ayuda={`${motivo.length}/${MOTIVO_MAX}`}>
        <Textarea id="bloqueo-motivo" rows={2} value={motivo} aria-invalid={!!errores.motivo} onChange={(e) => setMotivo(e.target.value)} />
      </Campo>
      <ErrorFormulario mensaje={error} />
      {afectadas.length > 0 && (
        <ul className="space-y-1 text-sm">
          {afectadas.map((id) => (
            <li key={id}>
              <Link to={`/reservas/${id}`} className="font-semibold text-brand-600 hover:underline">
                Cancelar la reserva {id.slice(0, 8)}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="flex justify-end">
        <Button type="submit" loading={guardando}>
          Crear bloqueo
        </Button>
      </div>
    </form>
  );
}
