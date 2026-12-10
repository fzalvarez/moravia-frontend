import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { buttonVariants } from "@/components/ui/button";
import { getEstructura, clavesEstructura } from "@/features/estructura/services/estructura.service";
import { Encabezado, Etiqueta } from "@/shared/components/app/Pagina";
import { Tabla, type Columna } from "@/shared/components/app/Tabla";
import { clavesAreas, listarAreas } from "../services/areas.service";
import { ALCANCES, APROBACIONES, ESTADOS_OPERATIVOS, type Area } from "../types";

/** Catálogo de áreas comunes del condominio (D-095). */
export default function AreasPage() {
  const navigate = useNavigate();
  const areas = useQuery({ queryKey: clavesAreas.lista, queryFn: listarAreas });
  const estructura = useQuery({ queryKey: clavesEstructura.estructura, queryFn: getEstructura });

  const nombreTorre = (torreId: string | null) => estructura.data?.torres.find((t) => t.id === torreId)?.nombre ?? "—";

  const columnas: Columna<Area>[] = [
    { titulo: "Área", celda: (a) => <span className="font-semibold text-gray-900">{a.nombre}</span> },
    {
      titulo: "Alcance",
      celda: (a) => (a.alcance === "torre" ? `Torre ${nombreTorre(a.torre_id)}` : ALCANCES.condominio),
    },
    {
      titulo: "Estado",
      celda: (a) => {
        const e = ESTADOS_OPERATIVOS[a.estado_operativo] ?? { texto: a.estado_operativo, tono: "gris" as const };
        return <Etiqueta tono={e.tono}>{e.texto}</Etiqueta>;
      },
    },
    { titulo: "Reserva", celda: (a) => (a.requiere_reserva ? `${APROBACIONES[a.aprobacion] ?? a.aprobacion}` : <span className="text-gray-500">Libre acceso</span>) },
    { titulo: "Duración", celda: (a) => <span className="whitespace-nowrap">{a.duracion_min_minutos}–{a.duracion_max_minutos} min</span> },
    { titulo: "Cancelación", celda: (a) => <span className="whitespace-nowrap">{a.plazo_cancelacion_horas} h antes</span> },
  ];

  return (
    <>
      <Encabezado
        titulo="Áreas comunes"
        descripcion="Espacios del condominio: horario, fotografías, aprobación y plazo de cancelación de cada uno."
        acciones={
          <>
            <Link to="/reservas" className={buttonVariants({ variant: "outline" })}>
              Reservas
            </Link>
            <Link to="/areas-comunes/nueva" className={buttonVariants({ variant: "default" })}>
              Nueva área
            </Link>
          </>
        }
      />
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <Tabla
          columnas={columnas}
          filas={areas.data}
          clave={(a) => a.id}
          cargando={areas.isPending}
          error={areas.isError ? areas.error : undefined}
          vacio="Aún no hay áreas comunes registradas."
          onFila={(a) => navigate(`/areas-comunes/${a.id}`)}
        />
      </div>
    </>
  );
}
