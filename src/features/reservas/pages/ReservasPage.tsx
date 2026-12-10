import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listarTodosDepartamentos } from "@/features/departamentos/services/departamentos.service";
import { clavesAreas, listarAreas } from "@/features/areas-comunes/services/areas.service";
import { Select } from "@/shared/components/app/Formulario";
import { Encabezado, Etiqueta, Pestanas } from "@/shared/components/app/Pagina";
import { Tabla, type Columna } from "@/shared/components/app/Tabla";
import { formatFecha } from "@/shared/lib/formato";
import { hora } from "@/features/areas-comunes/types";
import { clavesReservas, listarReservas, type FiltroReservas } from "../services/reservas.service";
import { ESTADOS_FILTRO, estadoReserva, type Reserva } from "../types";

type Pestana = "pendientes" | "todas";

/** Bandeja de reservas. Las pendientes son las que esperan aprobación manual. */
export default function ReservasPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [pestana, setPestana] = useState<Pestana>("pendientes");
  const [filtro, setFiltro] = useState<Omit<FiltroReservas, "estado">>({ area_id: params.get("area_id") ?? undefined });
  const [estado, setEstado] = useState("");

  const consulta: FiltroReservas = { ...filtro, estado: pestana === "pendientes" ? "pendiente" : estado || undefined };
  const reservas = useQuery({ queryKey: clavesReservas.lista(consulta), queryFn: () => listarReservas(consulta) });
  const areas = useQuery({ queryKey: clavesAreas.lista, queryFn: listarAreas });
  const departamentos = useQuery({ queryKey: ["departamentos", "activos"], queryFn: () => listarTodosDepartamentos(true) });

  const nombreArea = (id: string) => areas.data?.find((a) => a.id === id)?.nombre ?? "—";
  const codigoDepto = (id: string) => departamentos.data?.find((d) => d.id === id)?.codigo ?? "—";

  const columnas: Columna<Reserva>[] = [
    { titulo: "Fecha", celda: (r) => <span className="whitespace-nowrap">{formatFecha(r.fecha)}</span> },
    { titulo: "Horario", celda: (r) => <span className="whitespace-nowrap">{hora(r.hora_inicio)} – {hora(r.hora_fin)}</span> },
    { titulo: "Área", celda: (r) => nombreArea(r.area_id) },
    { titulo: "Departamento", celda: (r) => <span className="font-mono text-[13px]">{codigoDepto(r.departamento_id)}</span> },
    { titulo: "Personas", celda: (r) => r.personas },
    {
      titulo: "Estado",
      celda: (r) => {
        const e = estadoReserva(r.estado);
        return <Etiqueta tono={e.tono}>{e.texto}</Etiqueta>;
      },
    },
    { titulo: "Origen", celda: (r) => (r.en_nombre_de ? <Etiqueta tono="azul">Administración</Etiqueta> : <span className="text-gray-500">Departamento</span>) },
  ];

  return (
    <>
      <Encabezado
        titulo="Reservas"
        descripcion="Reservas de las áreas comunes. Las pendientes esperan su aprobación o rechazo."
        acciones={
          <>
            <Link to="/reservas/configuracion" className={buttonVariants({ variant: "outline" })}>
              Límites
            </Link>
            <Link to="/reservas/nueva" className={buttonVariants({ variant: "default" })}>
              Registrar reserva
            </Link>
          </>
        }
      />

      <Pestanas
        valor={pestana}
        opciones={[
          { valor: "pendientes", label: "Pendientes de aprobación" },
          { valor: "todas", label: "Todas" },
        ]}
        onChange={setPestana}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select aria-label="Filtrar por área" value={filtro.area_id ?? ""} onChange={(e) => setFiltro({ ...filtro, area_id: e.target.value || undefined })}>
          <option value="">Todas las áreas</option>
          {(areas.data ?? []).map((a) => (
            <option key={a.id} value={a.id}>
              {a.nombre}
            </option>
          ))}
        </Select>
        <Select aria-label="Filtrar por estado" disabled={pestana === "pendientes"} value={pestana === "pendientes" ? "pendiente" : estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Cualquier estado</option>
          {ESTADOS_FILTRO.map((e) => (
            <option key={e} value={e}>
              {estadoReserva(e).texto}
            </option>
          ))}
        </Select>
        <Input aria-label="Desde" type="date" value={filtro.desde ?? ""} onChange={(e) => setFiltro({ ...filtro, desde: e.target.value || undefined })} />
        <Input aria-label="Hasta" type="date" min={filtro.desde} value={filtro.hasta ?? ""} onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value || undefined })} />
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <Tabla
          columnas={columnas}
          filas={reservas.data}
          clave={(r) => r.id}
          cargando={reservas.isPending}
          error={reservas.isError ? reservas.error : undefined}
          vacio={pestana === "pendientes" ? "No hay reservas pendientes de aprobación." : "No hay reservas con este filtro."}
          onFila={(r) => navigate(`/reservas/${r.id}`)}
        />
      </div>
    </>
  );
}
