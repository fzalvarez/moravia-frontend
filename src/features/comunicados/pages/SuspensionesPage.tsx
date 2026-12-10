import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listarTodosDepartamentos } from "@/features/departamentos/services/departamentos.service";
import { Confirmar } from "@/shared/components/app/Dialogos";
import { Campo, ErrorFormulario, Select, Textarea } from "@/shared/components/app/Formulario";
import { Encabezado, Etiqueta, Tarjeta } from "@/shared/components/app/Pagina";
import { Tabla, type Columna } from "@/shared/components/app/Tabla";
import { formatFecha, formatFechaHora, hoyLima } from "@/shared/lib/formato";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { clavesComunicados, levantarSuspension, listarSuspensiones, suspenderDepartamento, type FiltroSuspensiones } from "../services/comunicados.service";
import { MOTIVO_MAX, estadoSuspension, type Suspension } from "../types";

type Campos = "departamento" | "motivo" | "hasta";

/** Suspensiones de publicar comunicados (D-091): impiden publicar, no retiran lo ya publicado. */
export default function SuspensionesPage() {
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<FiltroSuspensiones>({});
  const [levantar, setLevantar] = useState<Suspension | null>(null);
  const lista = useQuery({ queryKey: clavesComunicados.suspensiones(filtro), queryFn: () => listarSuspensiones(filtro) });

  const refrescar = () => qc.invalidateQueries({ queryKey: clavesComunicados.todas });

  const columnas: Columna<Suspension>[] = [
    { titulo: "Departamento", celda: (s) => <span className="font-mono text-[13px]">{s.departamento_codigo}</span> },
    { titulo: "Motivo", celda: (s) => <span className="block max-w-xs truncate">{s.motivo}</span> },
    { titulo: "Vigencia", celda: (s) => <span className="whitespace-nowrap">{s.hasta ? `Hasta ${formatFecha(s.hasta)}` : "Indefinida"}</span> },
    {
      titulo: "Estado",
      celda: (s) => {
        const e = estadoSuspension(s);
        return <Etiqueta tono={e.tono}>{e.texto}</Etiqueta>;
      },
    },
    { titulo: "Creada", celda: (s) => <span className="whitespace-nowrap text-gray-500">{formatFechaHora(s.creada_en)}</span> },
    {
      titulo: "",
      className: "text-right",
      celda: (s) =>
        estadoSuspension(s).texto === "Activa" ? (
          <Button variant="outline" size="sm" onClick={() => setLevantar(s)}>
            Levantar
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <Encabezado
        volver={{ to: "/comunicados", label: "Comunicados" }}
        titulo="Suspensiones"
        descripcion="Una suspensión impide que el departamento publique comunicados. No retira lo que ya publicó ni afecta a sus demás funciones."
      />

      <FormularioSuspension onCreada={refrescar} />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Select
          aria-label="Filtrar suspensiones"
          className="sm:w-56"
          value={filtro.activas === undefined ? "" : String(filtro.activas)}
          onChange={(e) => setFiltro({ activas: e.target.value === "" ? undefined : e.target.value === "true" })}
        >
          <option value="">Todas</option>
          <option value="true">Activas</option>
          <option value="false">Levantadas o vencidas</option>
        </Select>
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <Tabla
          columnas={columnas}
          filas={lista.data}
          clave={(s) => s.id}
          cargando={lista.isPending}
          error={lista.isError ? lista.error : undefined}
          vacio="No hay suspensiones con este filtro."
        />
      </div>

      <Confirmar
        abierto={levantar !== null}
        onCerrar={() => setLevantar(null)}
        titulo="Levantar suspensión"
        descripcion={levantar ? `El departamento ${levantar.departamento_codigo} podrá volver a publicar comunicados.` : ""}
        confirmar="Levantar"
        onConfirmar={async () => {
          if (!levantar) return;
          await levantarSuspension(levantar.id);
          refrescar();
          setLevantar(null);
          toast.success("Suspensión levantada.");
        }}
      />
    </>
  );
}

function FormularioSuspension({ onCreada }: { onCreada: () => void }) {
  const [departamentoId, setDepartamentoId] = useState("");
  const [motivo, setMotivo] = useState("");
  const [hasta, setHasta] = useState("");
  const [errores, setErrores] = useState<Partial<Record<Campos, string>>>({});
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const departamentos = useQuery({ queryKey: ["departamentos", "activos"], queryFn: () => listarTodosDepartamentos(true) });

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const nuevos: Partial<Record<Campos, string>> = {};
    if (!departamentoId) nuevos.departamento = "Elija un departamento.";
    if (!motivo.trim()) nuevos.motivo = "Indique el motivo.";
    else if (motivo.trim().length > MOTIVO_MAX) nuevos.motivo = `Máximo ${MOTIVO_MAX} caracteres.`;
    if (hasta && hasta < hoyLima()) nuevos.hasta = "La fecha no puede ser anterior a hoy.";
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    setGuardando(true);
    try {
      await suspenderDepartamento({ departamento_id: departamentoId, motivo: motivo.trim(), hasta: hasta || null });
      setDepartamentoId("");
      setMotivo("");
      setHasta("");
      onCreada();
      toast.success("Departamento suspendido.");
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo suspender el departamento."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Tarjeta titulo="Nueva suspensión" className="mb-6 max-w-2xl">
      <form onSubmit={guardar} noValidate className="space-y-5 p-6">
        <Campo id="departamento" label="Departamento" error={errores.departamento}>
          <Select id="departamento" value={departamentoId} aria-invalid={!!errores.departamento} onChange={(e) => setDepartamentoId(e.target.value)}>
            <option value="">Seleccione un departamento</option>
            {(departamentos.data ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.codigo}
              </option>
            ))}
          </Select>
        </Campo>
        <Campo id="motivo" label="Motivo" error={errores.motivo} ayuda={`${motivo.length}/${MOTIVO_MAX}`}>
          <Textarea id="motivo" rows={3} value={motivo} aria-invalid={!!errores.motivo} onChange={(e) => setMotivo(e.target.value)} />
        </Campo>
        <Campo id="hasta" label="Hasta (opcional)" error={errores.hasta} ayuda="Inclusive. Sin fecha, la suspensión es indefinida.">
          <Input id="hasta" type="date" min={hoyLima()} value={hasta} aria-invalid={!!errores.hasta} onChange={(e) => setHasta(e.target.value)} />
        </Campo>
        <ErrorFormulario mensaje={error} />
        <div className="flex justify-end">
          <Button type="submit" loading={guardando}>
            Suspender publicación
          </Button>
        </div>
      </form>
    </Tarjeta>
  );
}
