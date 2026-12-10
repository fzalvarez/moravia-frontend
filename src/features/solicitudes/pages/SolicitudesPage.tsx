import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/shared/components/app/Formulario";
import { Encabezado, Etiqueta } from "@/shared/components/app/Pagina";
import { Tabla, type Columna } from "@/shared/components/app/Tabla";
import { formatFechaHora } from "@/shared/lib/formato";
import { clavesSolicitudes, listarSolicitudes, type FiltroSolicitudes } from "../services/solicitudes.service";
import { CATEGORIAS, ESTADOS, nombreCategoria, nombreEstado, tonoEstado, type SolicitudResumen } from "../types";

const columnas: Columna<SolicitudResumen>[] = [
  {
    titulo: "Código",
    celda: (s) => (
      <span className="flex items-center gap-2 whitespace-nowrap font-mono text-[13px] font-semibold text-gray-900">
        {s.codigo}
        {s.pendiente_lectura && <Etiqueta tono="ambar">Nuevo mensaje</Etiqueta>}
      </span>
    ),
  },
  { titulo: "Categoría", celda: (s) => nombreCategoria(s.categoria) },
  { titulo: "Asunto", celda: (s) => <span className="block max-w-xs truncate">{s.asunto}</span> },
  { titulo: "Departamento", celda: (s) => s.departamento_codigo ?? "—" },
  { titulo: "Estado", celda: (s) => <Etiqueta tono={tonoEstado(s.estado)}>{nombreEstado(s.estado)}</Etiqueta> },
  { titulo: "Última actividad", celda: (s) => <span className="whitespace-nowrap text-gray-500">{formatFechaHora(s.ultima_actividad_en)}</span> },
];

/** Bandeja de solicitudes de los departamentos, con filtros por estado y categoría. */
export default function SolicitudesPage() {
  const navigate = useNavigate();
  const [filtro, setFiltro] = useState<FiltroSolicitudes>({});
  const lista = useQuery({ queryKey: clavesSolicitudes.lista(filtro), queryFn: () => listarSolicitudes(filtro) });

  return (
    <>
      <Encabezado
        titulo="Solicitudes"
        descripcion="Reclamos, solicitudes, incidencias y consultas de los departamentos. Se responden aquí; no se envían por correo ni WhatsApp."
        acciones={
          <Button variant="outline" onClick={() => navigate("/solicitudes/configuracion")}>
            <SettingsIcon className="size-4" /> Límites
          </Button>
        }
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Select aria-label="Filtrar por estado" className="sm:w-56" value={filtro.estado ?? ""} onChange={(e) => setFiltro((f) => ({ ...f, estado: e.target.value || undefined }))}>
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => (
            <option key={e} value={e}>
              {nombreEstado(e)}
            </option>
          ))}
        </Select>
        <Select aria-label="Filtrar por categoría" className="sm:w-56" value={filtro.categoria ?? ""} onChange={(e) => setFiltro((f) => ({ ...f, categoria: e.target.value || undefined }))}>
          <option value="">Todas las categorías</option>
          {CATEGORIAS.map((c) => (
            <option key={c} value={c}>
              {nombreCategoria(c)}
            </option>
          ))}
        </Select>
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <Tabla
          columnas={columnas}
          filas={lista.data}
          clave={(s) => s.id}
          cargando={lista.isPending}
          error={lista.isError ? lista.error : undefined}
          vacio="No hay solicitudes con esos filtros."
          onFila={(s) => navigate(`/solicitudes/${s.id}`)}
        />
      </div>
    </>
  );
}
