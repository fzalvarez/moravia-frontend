import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listarTodosDepartamentos } from "@/features/departamentos/services/departamentos.service";
import { ConMotivo } from "@/shared/components/app/Dialogos";
import { Select } from "@/shared/components/app/Formulario";
import { Encabezado, Etiqueta } from "@/shared/components/app/Pagina";
import { Tabla, type Columna } from "@/shared/components/app/Tabla";
import { formatFecha, formatFechaHora, hoyLima } from "@/shared/lib/formato";
import { anularVisita, clavesVisitas, listarVisitas, type FiltroVisitas } from "../services/visitas.service";
import { ESTADOS_VISITA, estadoVisita, type Visita } from "../types";

/** Registro de visitas de todos los departamentos. Por defecto, las de hoy. */
export default function VisitasPage() {
  const qc = useQueryClient();
  const hoy = hoyLima();
  const [filtro, setFiltro] = useState<FiltroVisitas>({ desde: hoy, hasta: hoy });
  const [anular, setAnular] = useState<Visita | null>(null);

  const visitas = useQuery({ queryKey: clavesVisitas.lista(filtro), queryFn: () => listarVisitas(filtro) });
  const departamentos = useQuery({ queryKey: ["departamentos", "activos"], queryFn: () => listarTodosDepartamentos(true) });

  const columnas: Columna<Visita>[] = [
    { titulo: "Fecha", celda: (v) => <span className="whitespace-nowrap">{formatFecha(v.fecha)}</span> },
    { titulo: "Código", celda: (v) => <span className="font-mono text-[13px] tracking-wider">{v.codigo}</span> },
    { titulo: "Visitante", celda: (v) => v.visitante },
    { titulo: "Departamento", celda: (v) => <span className="font-mono text-[13px]">{v.departamento_codigo}</span> },
    { titulo: "Personas", celda: (v) => v.personas },
    {
      titulo: "Estado",
      celda: (v) => {
        const e = estadoVisita(v.estado);
        return <Etiqueta tono={e.tono}>{e.texto}</Etiqueta>;
      },
    },
    { titulo: "Ingreso", celda: (v) => (v.ingreso_en ? <span className="whitespace-nowrap">{formatFechaHora(v.ingreso_en)}</span> : <span className="text-gray-400">—</span>) },
    {
      titulo: "",
      celda: (v) =>
        v.estado === "programada" ? (
          <Button variant="outline" size="sm" onClick={() => setAnular(v)}>
            Anular
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <Encabezado
        titulo="Visitas"
        descripcion="Visitas anunciadas por los departamentos. Los ingresos se registran desde Portería."
        acciones={
          <Link to="/porteria" className={buttonVariants({ variant: "default" })}>
            Ir a Portería
          </Link>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Input aria-label="Código" placeholder="Código" className="font-mono uppercase" value={filtro.codigo ?? ""} onChange={(e) => setFiltro({ ...filtro, codigo: e.target.value.toUpperCase() || undefined })} />
        <Select aria-label="Filtrar por departamento" value={filtro.departamento_id ?? ""} onChange={(e) => setFiltro({ ...filtro, departamento_id: e.target.value || undefined })}>
          <option value="">Todos los departamentos</option>
          {(departamentos.data ?? []).map((d) => (
            <option key={d.id} value={d.id}>
              {d.codigo}
            </option>
          ))}
        </Select>
        <Select aria-label="Filtrar por estado" value={filtro.estado ?? ""} onChange={(e) => setFiltro({ ...filtro, estado: e.target.value || undefined })}>
          <option value="">Cualquier estado</option>
          {ESTADOS_VISITA.map((e) => (
            <option key={e} value={e}>
              {estadoVisita(e).texto}
            </option>
          ))}
        </Select>
        <Input aria-label="Desde" type="date" value={filtro.desde ?? ""} onChange={(e) => setFiltro({ ...filtro, desde: e.target.value || undefined })} />
        <Input aria-label="Hasta" type="date" min={filtro.desde} value={filtro.hasta ?? ""} onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value || undefined })} />
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <Tabla
          columnas={columnas}
          filas={visitas.data}
          clave={(v) => v.id}
          cargando={visitas.isPending}
          error={visitas.isError ? visitas.error : undefined}
          vacio="No hay visitas con este filtro."
        />
      </div>

      {anular && (
        <ConMotivo
          titulo="Anular visita"
          descripcion={`${anular.visitante} · departamento ${anular.departamento_codigo}. El código ${anular.codigo} dejará de ser válido.`}
          onCerrar={() => setAnular(null)}
          onConfirmar={async (motivo) => {
            await anularVisita(anular.id, motivo);
            await qc.invalidateQueries({ queryKey: clavesVisitas.todas });
            toast.success("Visita anulada");
          }}
        />
      )}
    </>
  );
}
