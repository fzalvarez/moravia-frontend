import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listarTodosDepartamentos } from "@/features/departamentos/services/departamentos.service";
import { Modal } from "@/shared/components/app/Dialogos";
import { Campo, ErrorFormulario, Select } from "@/shared/components/app/Formulario";
import { Encabezado, Etiqueta } from "@/shared/components/app/Pagina";
import { Tabla, type Columna } from "@/shared/components/app/Tabla";
import { useIdempotencia } from "@/shared/hooks/useIdempotencia";
import { formatFechaHora } from "@/shared/lib/formato";
import { getApiErrorDetails, getApiErrorMessage } from "@/shared/lib/http-error";
import { clavesPaquetes, listarPaquetes, marcarEntrega, registrarPaquete, type FiltroPaquetes } from "../services/paqueteria.service";
import { estadoPaquete, type Paquete } from "../types";

/** Paquetería: recepción, entrega y registro de paquetes de todos los departamentos (D-111). */
export default function PaqueteriaPage() {
  const [filtro, setFiltro] = useState<FiltroPaquetes>({ estado: "pendiente" });
  const [registrar, setRegistrar] = useState(false);
  const [entregar, setEntregar] = useState<Paquete | null>(null);

  const paquetes = useQuery({ queryKey: clavesPaquetes.lista(filtro), queryFn: () => listarPaquetes(filtro) });
  const departamentos = useQuery({ queryKey: ["departamentos", "activos"], queryFn: () => listarTodosDepartamentos(true) });

  const columnas: Columna<Paquete>[] = [
    { titulo: "Recibido", celda: (p) => <span className="whitespace-nowrap">{formatFechaHora(p.recibido_en)}</span> },
    { titulo: "Departamento", celda: (p) => <span className="font-mono text-[13px]">{p.departamento_codigo}</span> },
    { titulo: "Remitente", celda: (p) => p.remitente ?? <span className="text-gray-400">—</span> },
    { titulo: "Descripción", celda: (p) => p.descripcion ?? <span className="text-gray-400">—</span> },
    {
      titulo: "Estado",
      celda: (p) => {
        const e = estadoPaquete(p.estado);
        return <Etiqueta tono={e.tono}>{e.texto}</Etiqueta>;
      },
    },
    {
      titulo: "Entrega",
      celda: (p) =>
        p.entregado_en ? (
          <span className="whitespace-nowrap">
            {formatFechaHora(p.entregado_en)} · {p.entregado_a}
          </span>
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
    {
      titulo: "",
      celda: (p) =>
        p.estado === "pendiente" ? (
          <Button variant="outline" size="sm" onClick={() => setEntregar(p)}>
            Entregar
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <Encabezado
        titulo="Paquetería"
        descripcion="Paquetes recibidos en portería para los departamentos."
        acciones={<Button onClick={() => setRegistrar(true)}>Registrar paquete</Button>}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select aria-label="Filtrar por estado" value={filtro.estado ?? "todos"} onChange={(e) => setFiltro({ ...filtro, estado: e.target.value })}>
          <option value="pendiente">Pendientes</option>
          <option value="entregado">Entregados</option>
          <option value="todos">Todos</option>
        </Select>
        <Select aria-label="Filtrar por departamento" value={filtro.departamento_id ?? ""} onChange={(e) => setFiltro({ ...filtro, departamento_id: e.target.value || undefined })}>
          <option value="">Todos los departamentos</option>
          {(departamentos.data ?? []).map((d) => (
            <option key={d.id} value={d.id}>
              {d.codigo}
            </option>
          ))}
        </Select>
        <Input aria-label="Recibido desde" type="date" value={filtro.desde ?? ""} onChange={(e) => setFiltro({ ...filtro, desde: e.target.value || undefined })} />
        <Input aria-label="Recibido hasta" type="date" min={filtro.desde} value={filtro.hasta ?? ""} onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value || undefined })} />
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <Tabla
          columnas={columnas}
          filas={paquetes.data}
          clave={(p) => p.id}
          cargando={paquetes.isPending}
          error={paquetes.isError ? paquetes.error : undefined}
          vacio="No hay paquetes con este filtro."
        />
      </div>

      {registrar && <FormularioRecepcion onCerrar={() => setRegistrar(false)} />}
      {entregar && <FormularioEntrega paquete={entregar} onCerrar={() => setEntregar(null)} />}
    </>
  );
}

function FormularioRecepcion({ onCerrar }: { onCerrar: () => void }) {
  const qc = useQueryClient();
  const { clave, renovar } = useIdempotencia();
  const [departamento, setDepartamento] = useState("");
  const [remitente, setRemitente] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const departamentos = useQuery({ queryKey: ["departamentos", "activos"], queryFn: () => listarTodosDepartamentos(true) });

  const guardar = useMutation({
    mutationFn: () =>
      registrarPaquete({
        departamento_id: departamento,
        remitente: remitente.trim() || undefined,
        descripcion: descripcion.trim() || undefined,
        clave_idempotencia: clave,
      }),
    onSuccess: (p) => {
      renovar();
      qc.invalidateQueries({ queryKey: clavesPaquetes.todas });
      toast.success(`Paquete registrado para el departamento ${p.departamento_codigo}.`);
      onCerrar();
    },
    onError: (e) => {
      setErrores(getApiErrorDetails(e));
      setError(getApiErrorMessage(e, "No se pudo registrar el paquete."));
    },
  });

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo="Registrar paquete"
      descripcion="Indique el departamento destinatario y el remitente o una descripción."
      ancho="sm"
      onSubmit={(e) => {
        e.preventDefault();
        const loc: Record<string, string> = {};
        if (!departamento) loc.departamento_id = "Requerido";
        if (!remitente.trim() && !descripcion.trim()) loc.descripcion = "Indique el remitente o una descripción";
        setErrores(loc);
        if (Object.keys(loc).length) return;
        setError(null);
        guardar.mutate();
      }}
      pie={
        <>
          <Button type="button" variant="outline" onClick={onCerrar} disabled={guardar.isPending}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            Registrar
          </Button>
        </>
      }
    >
      <Campo id="departamento_id" label="Departamento" error={errores.departamento_id}>
        <Select id="departamento_id" value={departamento} onChange={(e) => setDepartamento(e.target.value)} autoFocus>
          <option value="">Seleccione…</option>
          {(departamentos.data ?? []).map((d) => (
            <option key={d.id} value={d.id}>
              {d.codigo}
            </option>
          ))}
        </Select>
      </Campo>
      <Campo id="remitente" label="Remitente (opcional)" error={errores.remitente}>
        <Input id="remitente" maxLength={120} value={remitente} onChange={(e) => setRemitente(e.target.value)} />
      </Campo>
      <Campo id="descripcion" label="Descripción (opcional)" error={errores.descripcion}>
        <Input id="descripcion" maxLength={200} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
      </Campo>
      <ErrorFormulario mensaje={error} />
    </Modal>
  );
}

function FormularioEntrega({ paquete, onCerrar }: { paquete: Paquete; onCerrar: () => void }) {
  const qc = useQueryClient();
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState<string | null>(null);
  const guardar = useMutation({
    mutationFn: () => marcarEntrega(paquete.id, nombre.trim()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clavesPaquetes.todas });
      toast.success("Entrega registrada.");
      onCerrar();
    },
    onError: (e) => setError(getApiErrorMessage(e, "No se pudo registrar la entrega.")),
  });
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo="Registrar entrega"
      descripcion={`Departamento ${paquete.departamento_codigo}${paquete.remitente ? ` · ${paquete.remitente}` : ""}${paquete.descripcion ? ` · ${paquete.descripcion}` : ""}`}
      ancho="sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (!nombre.trim()) return setError("Indique a quién se entregó.");
        setError(null);
        guardar.mutate();
      }}
      pie={
        <>
          <Button type="button" variant="outline" onClick={onCerrar} disabled={guardar.isPending}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            Marcar entregado
          </Button>
        </>
      }
    >
      <Campo id="entregado_a" label="Entregado a">
        <Input id="entregado_a" maxLength={120} value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
      </Campo>
      <ErrorFormulario mensaje={error} />
    </Modal>
  );
}
