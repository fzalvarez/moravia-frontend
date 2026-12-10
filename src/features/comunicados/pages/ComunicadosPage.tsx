import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BanIcon, SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getEstructura, clavesEstructura } from "@/features/estructura/services/estructura.service";
import { Select } from "@/shared/components/app/Formulario";
import { Encabezado, Etiqueta } from "@/shared/components/app/Pagina";
import { Tabla, type Columna } from "@/shared/components/app/Tabla";
import { formatFechaHora } from "@/shared/lib/formato";
import { clavesComunicados, listarComunicados, resumenComunicados, type FiltroComunicados } from "../services/comunicados.service";
import { ESTADOS, estadoVisible, nombreEstado, tonoEstado, type ComunicadoResumen } from "../types";

const columnas: Columna<ComunicadoResumen>[] = [
  { titulo: "Asunto", celda: (c) => <span className="block max-w-xs truncate font-medium text-gray-900">{c.asunto}</span> },
  { titulo: "Torre", celda: (c) => c.torre ?? "—" },
  { titulo: "Departamento", celda: (c) => <span className="font-mono text-[13px]">{c.departamento_codigo}</span> },
  { titulo: "Remitente", celda: (c) => c.remitente_nombre },
  {
    titulo: "Estado",
    celda: (c) => {
      const e = estadoVisible(c);
      return <Etiqueta tono={tonoEstado(e)}>{nombreEstado(e)}</Etiqueta>;
    },
  },
  { titulo: "Publicado", celda: (c) => <span className="whitespace-nowrap text-gray-500">{c.publicado_en ? formatFechaHora(c.publicado_en) : "—"}</span> },
  { titulo: "Vence", celda: (c) => <span className="whitespace-nowrap text-gray-500">{c.vence_en ? formatFechaHora(c.vence_en) : "—"}</span> },
];

/** Comunicados entre vecinos de todas las torres, con filtros por torre y estado. */
export default function ComunicadosPage() {
  const navigate = useNavigate();
  const [filtro, setFiltro] = useState<FiltroComunicados>({});
  const lista = useQuery({ queryKey: clavesComunicados.lista(filtro), queryFn: () => listarComunicados(filtro) });
  const resumen = useQuery({ queryKey: clavesComunicados.resumen, queryFn: resumenComunicados });
  const estructura = useQuery({ queryKey: clavesEstructura.estructura, queryFn: getEstructura });
  const torres = estructura.data?.torres ?? [];
  const pendientes = resumen.data?.pendientes ?? 0;

  return (
    <>
      <Encabezado
        titulo="Comunicados"
        descripcion="Publicaciones entre vecinos de una misma torre. Se publican directamente, salvo que la administración exija aprobación previa."
        acciones={
          <>
            <Button variant="outline" onClick={() => navigate("/comunicados/suspensiones")}>
              <BanIcon className="size-4" /> Suspensiones
            </Button>
            <Button variant="outline" onClick={() => navigate("/comunicados/configuracion")}>
              <SettingsIcon className="size-4" /> Límites
            </Button>
          </>
        }
      />
      {pendientes > 0 && (
        <div className="mb-4">
          <Etiqueta tono="ambar">{pendientes === 1 ? "1 comunicado pendiente de aprobación" : `${pendientes} comunicados pendientes de aprobación`}</Etiqueta>
        </div>
      )}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Select aria-label="Filtrar por torre" className="sm:w-56" value={filtro.torre_id ?? ""} onChange={(e) => setFiltro((f) => ({ ...f, torre_id: e.target.value || undefined }))}>
          <option value="">Todas las torres</option>
          {torres.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </Select>
        <Select aria-label="Filtrar por estado" className="sm:w-56" value={filtro.estado ?? ""} onChange={(e) => setFiltro((f) => ({ ...f, estado: e.target.value || undefined }))}>
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => (
            <option key={e} value={e}>
              {nombreEstado(e)}
            </option>
          ))}
        </Select>
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <Tabla
          columnas={columnas}
          filas={lista.data}
          clave={(c) => c.id}
          cargando={lista.isPending}
          error={lista.isError ? lista.error : undefined}
          vacio="No hay comunicados con esos filtros."
          onFila={(c) => navigate(`/comunicados/${c.id}`)}
        />
      </div>
      {lista.isError && (
        <div className="mt-3 flex justify-end">
          <Button variant="outline" onClick={() => lista.refetch()}>
            Reintentar
          </Button>
        </div>
      )}
    </>
  );
}
