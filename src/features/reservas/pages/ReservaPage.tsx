import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { clavesAreas, listarAreas } from "@/features/areas-comunes/services/areas.service";
import { hora } from "@/features/areas-comunes/types";
import { listarTodosDepartamentos } from "@/features/departamentos/services/departamentos.service";
import { getPersona, nombreCompleto } from "@/features/personas/services/personas.service";
import { ConMotivo, Confirmar } from "@/shared/components/app/Dialogos";
import { Datos, Encabezado, Etiqueta, Tarjeta } from "@/shared/components/app/Pagina";
import { ErrorConsulta } from "@/shared/components/app/Tabla";
import { formatFecha, formatFechaHora } from "@/shared/lib/formato";
import { aprobarReserva, cancelarReserva, clavesReservas, obtenerReserva, rechazarReserva } from "../services/reservas.service";
import { estadoReserva } from "../types";

type Accion = "aprobar" | "rechazar" | "cancelar" | null;

/** Detalle de una reserva. Solo se actúa sobre las pendientes o confirmadas (estado vigente). */
export default function ReservaPage() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const [accion, setAccion] = useState<Accion>(null);
  const reserva = useQuery({ queryKey: clavesReservas.uno(id), queryFn: () => obtenerReserva(id), enabled: !!id });
  const areas = useQuery({ queryKey: clavesAreas.lista, queryFn: listarAreas });
  const departamentos = useQuery({ queryKey: ["departamentos", "activos"], queryFn: () => listarTodosDepartamentos(true) });
  const persona = useQuery({
    queryKey: ["personas", reserva.data?.persona_id],
    queryFn: () => getPersona(reserva.data!.persona_id),
    enabled: !!reserva.data,
  });

  if (reserva.isError) return <ErrorConsulta error={reserva.error} />;
  if (!reserva.data) return <p className="text-sm text-gray-500">Cargando reserva…</p>;

  const r = reserva.data;
  const estado = estadoReserva(r.estado);
  const area = areas.data?.find((a) => a.id === r.area_id);
  const depto = departamentos.data?.find((d) => d.id === r.departamento_id);
  const vigente = r.estado === "pendiente" || r.estado === "confirmada";

  const tras = async (texto: string) => {
    await qc.invalidateQueries({ queryKey: clavesReservas.todas });
    toast.success(texto);
    setAccion(null);
  };

  return (
    <>
      <Encabezado
        volver={{ to: "/reservas", label: "Reservas" }}
        titulo={`Reserva de ${area?.nombre ?? "área común"}`}
        descripcion={depto ? `Departamento ${depto.codigo}` : undefined}
        acciones={
          vigente ? (
            <>
              {r.estado === "pendiente" && (
                <>
                  <Button variant="outline" onClick={() => setAccion("rechazar")}>
                    Rechazar
                  </Button>
                  <Button onClick={() => setAccion("aprobar")}>Aprobar</Button>
                </>
              )}
              <Button variant="outline" onClick={() => setAccion("cancelar")}>
                Cancelar reserva
              </Button>
            </>
          ) : undefined
        }
      />

      <Tarjeta titulo="Datos de la reserva" className="max-w-3xl">
        <div className="p-5">
          <Datos
            items={[
              { label: "Estado", valor: <Etiqueta tono={estado.tono}>{estado.texto}</Etiqueta> },
              { label: "Fecha", valor: formatFecha(r.fecha) },
              { label: "Horario", valor: `${hora(r.hora_inicio)} – ${hora(r.hora_fin)}` },
              { label: "Personas", valor: r.personas },
              { label: "Área", valor: area?.nombre ?? "—" },
              { label: "Departamento", valor: depto?.codigo ?? "—" },
              { label: "Solicitante", valor: persona.data ? nombreCompleto(persona.data) : "—" },
              { label: "Origen", valor: r.en_nombre_de ? "Registrada por la administración" : "Registrada por el departamento" },
              { label: "Creada", valor: formatFechaHora(r.creada_en) },
              { label: "Resuelta", valor: r.resuelta_en ? formatFechaHora(r.resuelta_en) : "—" },
              { label: "Motivo", valor: r.motivo ?? "—" },
              { label: "Cancelada por", valor: r.cancelada_por ? (r.cancelada_por === "administracion" ? "Administración" : "Departamento") : "—" },
            ]}
          />
        </div>
      </Tarjeta>

      <Confirmar
        abierto={accion === "aprobar"}
        onCerrar={() => setAccion(null)}
        titulo="Aprobar reserva"
        descripcion="La franja quedará confirmada para el departamento."
        confirmar="Aprobar"
        peligro={false}
        onConfirmar={async () => {
          await aprobarReserva(r.id);
          await tras("Reserva aprobada.");
        }}
      />

      {accion === "rechazar" && (
        <ConMotivo
          titulo="Rechazar reserva"
          descripcion="El departamento verá el motivo y la franja quedará libre."
          confirmar="Rechazar"
          onCerrar={() => setAccion(null)}
          onConfirmar={async (motivo) => {
            await rechazarReserva(r.id, motivo);
            await tras("Reserva rechazada.");
          }}
        />
      )}

      {accion === "cancelar" && (
        <ConMotivo
          titulo="Cancelar reserva"
          descripcion="La cancelación administrativa no tiene plazo. El departamento verá el motivo."
          confirmar="Cancelar reserva"
          onCerrar={() => setAccion(null)}
          onConfirmar={async (motivo) => {
            await cancelarReserva(r.id, motivo);
            await tras("Reserva cancelada.");
          }}
        />
      )}
    </>
  );
}
