import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConMotivo } from "@/shared/components/app/Dialogos";
import { Datos, Encabezado, Etiqueta, Tarjeta } from "@/shared/components/app/Pagina";
import { ErrorConsulta } from "@/shared/components/app/Tabla";
import { TableStateBlock } from "@/shared/components/TableState";
import { formatFechaHora } from "@/shared/lib/formato";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { aprobarComunicado, clavesComunicados, descargarFoto, obtenerComunicado, rechazarComunicado, retirarComunicado } from "../services/comunicados.service";
import { estadoVisible, nombreEstado, tonoEstado } from "../types";

/** Detalle de un comunicado: aprobación, rechazo y retiro por la administración (motivo obligatorio). */
export default function ComunicadoPage() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const [rechazando, setRechazando] = useState(false);
  const [retirando, setRetirando] = useState(false);
  const comunicado = useQuery({ queryKey: clavesComunicados.uno(id), queryFn: () => obtenerComunicado(id) });

  const refrescar = () => qc.invalidateQueries({ queryKey: clavesComunicados.todas });

  if (comunicado.isPending) return <TableStateBlock variant="loading" />;
  if (comunicado.isError) return <ErrorConsulta error={comunicado.error} />;

  const c = comunicado.data;
  const estado = estadoVisible(c);
  const pendiente = c.estado === "pendiente";
  const retirable = c.estado === "pendiente" || c.estado === "publicado";

  const aprobar = async () => {
    try {
      await aprobarComunicado(id);
      refrescar();
      toast.success("Comunicado aprobado y publicado.");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "No se pudo aprobar el comunicado."));
    }
  };

  const descargar = async (foto: (typeof c.fotos)[number]) => {
    try {
      await descargarFoto(foto);
    } catch (e) {
      toast.error(getApiErrorMessage(e, "No se pudo abrir la fotografía."));
    }
  };

  return (
    <>
      <Encabezado
        volver={{ to: "/comunicados", label: "Comunicados" }}
        titulo={c.asunto}
        descripcion={`${c.torre ?? "Sin torre"} · Departamento ${c.departamento_codigo}`}
        acciones={
          <>
            {pendiente && <Button onClick={aprobar}>Aprobar</Button>}
            {pendiente && (
              <Button variant="outline" onClick={() => setRechazando(true)}>
                Rechazar
              </Button>
            )}
            {retirable && (
              <Button variant="outline" onClick={() => setRetirando(true)}>
                Retirar
              </Button>
            )}
          </>
        }
      />

      <Tarjeta titulo="Datos" className="mb-6">
        <div className="p-5">
          <Datos
            items={[
              { label: "Remitente", valor: c.remitente_nombre },
              { label: "Departamento", valor: c.departamento_codigo },
              { label: "Torre", valor: c.torre ?? "—" },
              { label: "Estado", valor: <Etiqueta tono={tonoEstado(estado)}>{nombreEstado(estado)}</Etiqueta> },
              { label: "Publicado", valor: c.publicado_en ? formatFechaHora(c.publicado_en) : "—" },
              { label: c.vencido ? "Venció" : "Vence", valor: c.vence_en ? formatFechaHora(c.vence_en) : "—" },
              { label: "Creado", valor: formatFechaHora(c.creado_en) },
              ...(c.motivo_rechazo ? [{ label: "Motivo del rechazo", valor: c.motivo_rechazo }] : []),
              ...(c.retirado_por ? [{ label: "Retirado por", valor: c.retirado_por }] : []),
              ...(c.motivo_retiro ? [{ label: "Motivo del retiro", valor: c.motivo_retiro }] : []),
            ]}
          />
        </div>
      </Tarjeta>

      <Tarjeta titulo="Texto" className="mb-6">
        <p className="whitespace-pre-line p-5 text-sm text-gray-800">{c.cuerpo}</p>
      </Tarjeta>

      {c.fotos.length > 0 && (
        <Tarjeta titulo="Fotografías" className="mb-6">
          <ul className="flex flex-wrap gap-2 p-5">
            {c.fotos.map((f) => (
              <li key={f.id}>
                <Button variant="outline" size="sm" onClick={() => descargar(f)}>
                  {f.nombre_archivo}
                </Button>
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}

      {rechazando && (
        <ConMotivo
          titulo="Rechazar comunicado"
          descripcion="El comunicado no se publica. El departamento autor verá el motivo."
          confirmar="Rechazar"
          onCerrar={() => setRechazando(false)}
          onConfirmar={async (motivo) => {
            await rechazarComunicado(id, motivo);
            refrescar();
            setRechazando(false);
            toast.success("Comunicado rechazado.");
          }}
        />
      )}

      {retirando && (
        <ConMotivo
          titulo="Retirar comunicado"
          descripcion="Deja de verse para los vecinos. El departamento autor verá el motivo y que lo retiró la administración."
          confirmar="Retirar"
          onCerrar={() => setRetirando(false)}
          onConfirmar={async (motivo) => {
            await retirarComunicado(id, motivo);
            refrescar();
            setRetirando(false);
            toast.success("Comunicado retirado.");
          }}
        />
      )}
    </>
  );
}
