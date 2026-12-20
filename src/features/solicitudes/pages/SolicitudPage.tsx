import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Confirmar } from "@/shared/components/app/Dialogos";
import { Datos, Encabezado, Etiqueta, Tarjeta } from "@/shared/components/app/Pagina";
import { ErrorConsulta } from "@/shared/components/app/Tabla";
import { TableStateBlock } from "@/shared/components/TableState";
import { usePermisos } from "@/shared/hooks/usePermisos";
import { formatFechaHora } from "@/shared/lib/formato";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { Hilo } from "../components/Hilo";
import { GestionIncidenciaCampos } from "../components/GestionIncidencia";
import { Respuesta } from "../components/Respuesta";
import { cerrarSolicitud, clavesSolicitudes, marcarEnAtencion, marcarLeida, obtenerSolicitud } from "../services/solicitudes.service";
import { nombreCategoria, nombreEstado, tonoEstado } from "../types";

/** Detalle de una solicitud: hilo, respuesta, atención y cierre. */
export default function SolicitudPage() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const { puede } = usePermisos();
  const [cerrando, setCerrando] = useState(false);
  const solicitud = useQuery({ queryKey: clavesSolicitudes.uno(id), queryFn: () => obtenerSolicitud(id) });
  const pendiente = solicitud.data?.pendiente_lectura;

  // Al abrir la solicitud se marca como leída; el indicador se apaga al refrescar.
  useEffect(() => {
    if (!pendiente) return;
    marcarLeida(id)
      .then(() => qc.invalidateQueries({ queryKey: clavesSolicitudes.todas }))
      .catch((e) => toast.error(getApiErrorMessage(e, "No se pudo marcar la solicitud como leída.")));
  }, [id, pendiente, qc]);

  const refrescar = () => qc.invalidateQueries({ queryKey: clavesSolicitudes.todas });

  const enAtencion = async () => {
    try {
      await marcarEnAtencion(id);
      refrescar();
      toast.success("Solicitud en atención.");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "No se pudo cambiar el estado."));
    }
  };

  if (solicitud.isPending) return <TableStateBlock variant="loading" />;
  if (solicitud.isError) return <ErrorConsulta error={solicitud.error} />;

  const s = solicitud.data;
  const cerrada = s.estado === "cerrada";
  const puedeAtender = puede("solicitudes.gestionar") && (s.estado === "recibida" || s.estado === "respondida");

  return (
    <>
      <Encabezado
        volver={{ to: "/solicitudes", label: "Solicitudes" }}
        titulo={<span className="font-mono">{s.codigo}</span>}
        descripcion={s.asunto}
        acciones={
          <>
            {puedeAtender && (
              <Button variant="outline" onClick={enAtencion}>
                Marcar en atención
              </Button>
            )}
            {!cerrada && <Button onClick={() => setCerrando(true)}>Cerrar solicitud</Button>}
          </>
        }
      />

      {s.advertencias.length > 0 && (
        <div className="mb-4 rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-900">
          Posible duplicada de otra solicitud abierta de la misma categoría: {s.advertencias.flatMap((a) => a.solicitudes).join(", ")}.
        </div>
      )}

      <Tarjeta titulo="Datos" className="mb-6">
        <div className="p-5">
          <Datos
            items={[
              { label: "Departamento", valor: s.departamento_codigo ?? "—" },
              { label: "Categoría", valor: nombreCategoria(s.categoria) },
              { label: "Estado", valor: <Etiqueta tono={tonoEstado(s.estado)}>{nombreEstado(s.estado)}</Etiqueta> },
              { label: "Creada", valor: formatFechaHora(s.creada_en) },
              { label: "Última actividad", valor: formatFechaHora(s.ultima_actividad_en) },
              { label: "Cerrada por", valor: s.cerrada_por && s.cerrada_en ? `${s.cerrada_por} · ${formatFechaHora(s.cerrada_en)}` : "—" },
            ]}
          />
        </div>
      </Tarjeta>

      {s.categoria === "incidencia" && puede("solicitudes.gestionar") && (
        <Tarjeta titulo="Gestión de la incidencia" className="mb-6">
          <GestionIncidenciaCampos solicitud={s} />
        </Tarjeta>
      )}

      <Tarjeta titulo="Conversación" className="mb-6">
        <div className="space-y-6 p-5">
          <Hilo mensajes={s.mensajes} />
          {cerrada ? (
            <p className="text-sm text-gray-500">La solicitud está cerrada y no admite nuevas respuestas.</p>
          ) : (
            <Respuesta solicitudId={id} />
          )}
        </div>
      </Tarjeta>

      <Confirmar
        abierto={cerrando}
        onCerrar={() => setCerrando(false)}
        titulo="Cerrar solicitud"
        descripcion="Quedará registrado que la cierra la administración. El departamento podrá consultarla, pero no responder."
        confirmar="Cerrar solicitud"
        onConfirmar={async () => {
          await cerrarSolicitud(id);
          refrescar();
          toast.success("Solicitud cerrada.");
        }}
      />
    </>
  );
}
