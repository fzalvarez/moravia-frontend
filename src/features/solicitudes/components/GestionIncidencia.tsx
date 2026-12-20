import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Select } from "@/shared/components/app/Formulario";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { clavesSolicitudes, gestionarIncidencia, listarResponsables } from "../services/solicitudes.service";
import { PRIORIDADES, nombrePrioridad, type GestionIncidencia, type SolicitudDetalle } from "../types";

/**
 * Prioridad y responsable de una incidencia (D-112, D-122, D-131). Ambos son
 * opcionales: se puede cerrar la incidencia sin asignarlos. Solo los ve la
 * administración; el departamento no.
 */
export function GestionIncidenciaCampos({ solicitud }: { solicitud: SolicitudDetalle }) {
  const qc = useQueryClient();
  const responsables = useQuery({ queryKey: clavesSolicitudes.responsables, queryFn: listarResponsables });
  const cerrada = solicitud.estado === "cerrada";

  const guardar = async (cambio: GestionIncidencia) => {
    try {
      await gestionarIncidencia(solicitud.id, cambio);
      await qc.invalidateQueries({ queryKey: clavesSolicitudes.todas });
      toast.success("Incidencia actualizada.");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "No se pudo actualizar la incidencia."));
    }
  };

  // El responsable actual puede haberse desactivado: se conserva en la lista para mostrarlo.
  const opciones = responsables.data ?? [];
  const actual = solicitud.responsable;
  const conActual = actual && !opciones.some((r) => r.usuario_id === actual.usuario_id) ? [actual, ...opciones] : opciones;

  return (
    <div className="grid gap-4 p-5 sm:grid-cols-2">
      <label className="space-y-1.5 text-sm">
        <span className="font-medium text-gray-700">Prioridad</span>
        <Select
          aria-label="Prioridad"
          value={solicitud.prioridad ?? ""}
          disabled={cerrada}
          onChange={(e) => guardar({ prioridad: e.target.value || null })}
        >
          <option value="">Sin prioridad</option>
          {PRIORIDADES.map((p) => (
            <option key={p} value={p}>
              {nombrePrioridad(p)}
            </option>
          ))}
        </Select>
      </label>
      <label className="space-y-1.5 text-sm">
        <span className="font-medium text-gray-700">Responsable</span>
        <Select
          aria-label="Responsable"
          value={actual?.usuario_id ?? ""}
          disabled={cerrada || responsables.isPending}
          onChange={(e) => guardar({ responsable_usuario_id: e.target.value || null })}
        >
          <option value="">Sin responsable</option>
          {conActual.map((r) => (
            <option key={r.usuario_id} value={r.usuario_id}>
              {r.nombre}
            </option>
          ))}
        </Select>
      </label>
      <p className="text-xs text-gray-500 sm:col-span-2">
        Opcionales. Si la orden se da de palabra, basta con cerrar la incidencia al resolverse. El departamento no ve estos datos.
      </p>
    </div>
  );
}
