import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clavesAreas, listarAreas } from "@/features/areas-comunes/services/areas.service";
import { hora, type Area } from "@/features/areas-comunes/types";
import { listarTodosDepartamentos } from "@/features/departamentos/services/departamentos.service";
import { getPersona, NOMBRE_VINCULO, nombreCompleto, vinculosDeDepartamento } from "@/features/personas/services/personas.service";
import { Campo, ErrorFormulario, Select } from "@/shared/components/app/Formulario";
import { Encabezado, Etiqueta, Tarjeta } from "@/shared/components/app/Pagina";
import { ErrorConsulta } from "@/shared/components/app/Tabla";
import { hoyLima } from "@/shared/lib/formato";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { clavesReservas, disponibilidadArea, registrarReservaEnNombreDe } from "../services/reservas.service";

type Campos = "departamento" | "persona" | "area" | "fecha" | "inicio" | "fin" | "personas";

const TEXTO_FRANJA: Record<string, string> = { libre: "Libre", ocupada: "Ocupada", bloqueada: "Bloqueada", no_disponible: "No disponible" };
const TONO_FRANJA: Record<string, "verde" | "rojo" | "gris" | "ambar"> = { libre: "verde", ocupada: "rojo", bloqueada: "ambar", no_disponible: "gris" };

/** Día de la semana como lo guarda la API: 0 = lunes. */
const diaSemana = (fecha: string) => (new Date(`${fecha}T12:00:00`).getDay() + 6) % 7;
const aMinutos = (t: string) => {
  const [h, m] = hora(t).split(":").map(Number);
  return h * 60 + m;
};
const aHora = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** Registro de una reserva por la administración en representación de un departamento (D-101). */
export default function NuevaReservaPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [departamentoId, setDepartamentoId] = useState("");
  const [personaId, setPersonaId] = useState("");
  const [areaId, setAreaId] = useState("");
  const [fecha, setFecha] = useState("");
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [personas, setPersonas] = useState("1");
  const [errores, setErrores] = useState<Partial<Record<Campos, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  // La misma clave se reenvía si la petición falla: la API devuelve la reserva ya creada (idempotencia).
  const [clave] = useState(() => crypto.randomUUID());

  const departamentos = useQuery({ queryKey: ["departamentos", "activos"], queryFn: () => listarTodosDepartamentos(true) });
  const areas = useQuery({ queryKey: clavesAreas.lista, queryFn: listarAreas });
  const ocupantes = useQuery({
    queryKey: ["personas", "ocupantes", departamentoId],
    enabled: !!departamentoId,
    queryFn: async () => {
      const vinculos = await vinculosDeDepartamento(departamentoId, true);
      return Promise.all(vinculos.map(async (v) => ({ id: v.persona_id, tipo: v.tipo, nombre: nombreCompleto(await getPersona(v.persona_id)) })));
    },
  });
  const disponibilidad = useQuery({
    queryKey: clavesReservas.disponibilidad(areaId, fecha),
    enabled: !!areaId && !!fecha,
    queryFn: () => disponibilidadArea(areaId, fecha),
  });

  const area: Area | undefined = areas.data?.find((a) => a.id === areaId);
  const reservables = (areas.data ?? []).filter((a) => a.requiere_reserva && a.estado_operativo === "activa");

  // Horario del área para el día elegido.
  const horarioDia = useMemo(() => (area && fecha ? area.horario.find((h) => h.dia_semana === diaSemana(fecha)) : undefined), [area, fecha]);
  const opcionesInicio: number[] = [];
  const opcionesFin: number[] = [];
  if (horarioDia) {
    for (let m = aMinutos(horarioDia.hora_inicio); m < aMinutos(horarioDia.hora_fin); m += 30) opcionesInicio.push(m);
    if (inicio) for (let m = aMinutos(inicio) + 30; m <= aMinutos(horarioDia.hora_fin); m += 30) opcionesFin.push(m);
  }

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const nuevos: Partial<Record<Campos, string>> = {};
    if (!departamentoId) nuevos.departamento = "Elija un departamento.";
    if (!personaId) nuevos.persona = "Elija quién solicita la reserva.";
    if (!areaId) nuevos.area = "Elija un área.";
    if (!fecha) nuevos.fecha = "Elija una fecha.";
    else if (fecha < hoyLima()) nuevos.fecha = "La fecha no puede ser anterior a hoy.";
    if (!inicio) nuevos.inicio = "Elija la hora de inicio.";
    if (!fin) nuevos.fin = "Elija la hora de fin.";
    const n = Number(personas);
    if (!Number.isInteger(n) || n < 1 || (area && n > area.capacidad)) nuevos.personas = `Entre 1 y ${area?.capacidad ?? "la capacidad del área"}.`;
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    setGuardando(true);
    try {
      const reserva = await registrarReservaEnNombreDe({
        departamento_id: departamentoId,
        persona_id: personaId,
        area_id: areaId,
        fecha,
        hora_inicio: inicio,
        hora_fin: fin,
        personas: n,
        clave_idempotencia: clave,
      });
      await qc.invalidateQueries({ queryKey: clavesReservas.todas });
      toast.success("Reserva registrada.");
      navigate(`/reservas/${reserva.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo registrar la reserva."));
    } finally {
      setGuardando(false);
    }
  };

  if (areas.isError) return <ErrorConsulta error={areas.error} />;

  return (
    <>
      <Encabezado volver={{ to: "/reservas", label: "Reservas" }} titulo="Registrar reserva" descripcion="Reserva a nombre de un departamento. Se aplican los mismos límites y reglas que a una reserva del propio departamento." />

      <Tarjeta className="max-w-2xl">
        <form onSubmit={guardar} noValidate className="space-y-5 p-6">
          <Campo id="departamento" label="Departamento" error={errores.departamento}>
            <Select id="departamento" value={departamentoId} aria-invalid={!!errores.departamento} onChange={(e) => {
              setDepartamentoId(e.target.value);
              setPersonaId("");
            }}>
              <option value="">Seleccione un departamento</option>
              {(departamentos.data ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.codigo}
                </option>
              ))}
            </Select>
          </Campo>

          <Campo id="persona" label="Solicita" error={errores.persona} ayuda={departamentoId && ocupantes.data?.length === 0 ? "El departamento no tiene ocupantes vigentes." : undefined}>
            <Select id="persona" value={personaId} disabled={!departamentoId} aria-invalid={!!errores.persona} onChange={(e) => setPersonaId(e.target.value)}>
              <option value="">Seleccione un ocupante</option>
              {(ocupantes.data ?? []).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nombre} ({NOMBRE_VINCULO[o.tipo]})
                </option>
              ))}
            </Select>
          </Campo>

          <Campo id="area" label="Área común" error={errores.area} ayuda="Solo se muestran las áreas activas que requieren reserva.">
            <Select id="area" value={areaId} aria-invalid={!!errores.area} onChange={(e) => {
              setAreaId(e.target.value);
              setInicio("");
              setFin("");
            }}>
              <option value="">Seleccione un área</option>
              {reservables.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </Select>
          </Campo>

          <Campo id="fecha" label="Fecha" error={errores.fecha}>
            <Input id="fecha" type="date" min={hoyLima()} value={fecha} aria-invalid={!!errores.fecha} onChange={(e) => {
              setFecha(e.target.value);
              setInicio("");
              setFin("");
            }} />
          </Campo>

          {area && fecha && !horarioDia && <p className="text-[13px] text-gray-500">{area.nombre} no atiende ese día.</p>}

          {disponibilidad.data && disponibilidad.data.franjas.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-gray-700">Disponibilidad del día</p>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {disponibilidad.data.franjas.map((f) => (
                  <span key={f.inicio} className="inline-flex items-center gap-1.5 text-[12px]">
                    <span className="font-mono">{hora(f.inicio)}</span>
                    <Etiqueta tono={TONO_FRANJA[f.estado] ?? "gris"}>{TEXTO_FRANJA[f.estado] ?? f.estado}</Etiqueta>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <Campo id="inicio" label="Hora de inicio" error={errores.inicio}>
              <Select id="inicio" value={inicio} disabled={!horarioDia} aria-invalid={!!errores.inicio} onChange={(e) => {
                setInicio(e.target.value);
                setFin("");
              }}>
                <option value="">Seleccione</option>
                {opcionesInicio.map((m) => (
                  <option key={m} value={aHora(m)}>
                    {aHora(m)}
                  </option>
                ))}
              </Select>
            </Campo>
            <Campo id="fin" label="Hora de fin" error={errores.fin}>
              <Select id="fin" value={fin} disabled={!inicio} aria-invalid={!!errores.fin} onChange={(e) => setFin(e.target.value)}>
                <option value="">Seleccione</option>
                {opcionesFin.map((m) => (
                  <option key={m} value={aHora(m)}>
                    {aHora(m)}
                  </option>
                ))}
              </Select>
            </Campo>
          </div>

          <Campo id="personas" label="Personas" error={errores.personas} ayuda={area ? `Capacidad del área: ${area.capacidad}.` : undefined}>
            <Input id="personas" type="number" min={1} max={area?.capacidad} value={personas} aria-invalid={!!errores.personas} onChange={(e) => setPersonas(e.target.value)} />
          </Campo>

          <ErrorFormulario mensaje={error} />
          <div className="flex justify-end">
            <Button type="submit" loading={guardando}>
              Registrar reserva
            </Button>
          </div>
        </form>
      </Tarjeta>
    </>
  );
}
