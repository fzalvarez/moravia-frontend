import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { getEstructura, clavesEstructura } from "@/features/estructura/services/estructura.service";
import { Campo, ErrorFormulario, Select, Textarea } from "@/shared/components/app/Formulario";
import { Encabezado, Tarjeta } from "@/shared/components/app/Pagina";
import { ErrorConsulta } from "@/shared/components/app/Tabla";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { AreaBloqueos } from "../components/AreaBloqueos";
import { AreaFotos } from "../components/AreaFotos";
import { actualizarArea, clavesAreas, crearArea, obtenerArea } from "../services/areas.service";
import { ALCANCES, APROBACIONES, DIAS, ESTADOS_OPERATIVOS, RANGOS_AREA, hora, type Area, type AreaEntrada, type AreaHorarioEntrada } from "../types";

type Dia = { activo: boolean; inicio: string; fin: string };
type Form = {
  nombre: string;
  descripcion: string;
  ubicacion: string;
  capacidad: string;
  alcance: "condominio" | "torre";
  torre_id: string;
  estado_operativo: string;
  requiere_reserva: boolean;
  aprobacion: string;
  plazo: string;
  duracionMin: string;
  duracionMax: string;
  condiciones: string;
  dias: Dia[];
};
type CampoForm = keyof Omit<Form, "dias">;

const DIA_INICIAL: Dia = { activo: false, inicio: "08:00", fin: "18:00" };

const formInicial = (a?: Area): Form => ({
  nombre: a?.nombre ?? "",
  descripcion: a?.descripcion ?? "",
  ubicacion: a?.ubicacion ?? "",
  capacidad: String(a?.capacidad ?? 10),
  alcance: a?.alcance === "torre" ? "torre" : "condominio",
  torre_id: a?.torre_id ?? "",
  estado_operativo: a?.estado_operativo ?? "activa",
  requiere_reserva: a?.requiere_reserva ?? true,
  aprobacion: a?.aprobacion ?? "automatica",
  plazo: String(a?.plazo_cancelacion_horas ?? 24),
  duracionMin: String(a?.duracion_min_minutos ?? 60),
  duracionMax: String(a?.duracion_max_minutos ?? 180),
  condiciones: a?.condiciones_uso ?? "",
  dias: DIAS.map((_, i) => {
    const h = a?.horario.find((x) => x.dia_semana === i);
    return h ? { activo: true, inicio: hora(h.hora_inicio), fin: hora(h.hora_fin) } : { ...DIA_INICIAL };
  }),
});

const esEntero = (v: string, min: number, max: number) => {
  const n = Number(v);
  return v.trim() !== "" && Number.isInteger(n) && n >= min && n <= max;
};
const enMalla = (t: string) => Number(t.slice(3, 5)) % 30 === 0;
const minutos = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Área común: alta, edición, horario semanal, fotografías y bloqueos (D-095 a D-100). */
export default function AreaPage() {
  const { id = "nueva" } = useParams();
  const esNueva = id === "nueva";
  const area = useQuery({ queryKey: clavesAreas.uno(id), queryFn: () => obtenerArea(id), enabled: !esNueva });
  const estructura = useQuery({ queryKey: clavesEstructura.estructura, queryFn: getEstructura });
  const torres = estructura.data?.torres ?? [];

  if (!esNueva && area.isError) return <ErrorConsulta error={area.error} />;
  if (!esNueva && !area.data) return <p className="text-sm text-gray-500">Cargando área…</p>;

  const a = area.data;
  return (
    <>
      <Encabezado
        volver={{ to: "/areas-comunes", label: "Áreas comunes" }}
        titulo={a ? a.nombre : "Nueva área común"}
        descripcion={a ? "Datos, horario, fotografías y bloqueos del área." : "Espacio del condominio que los departamentos podrán reservar o consultar."}
      />
      {/* La clave cambia al guardar: el formulario vuelve a leer el área recién guardada. */}
      <FormularioArea key={a ? a.actualizada_en : "nueva"} area={a} torres={torres} />
      {a && (
        <div className="mt-6 space-y-6">
          <AreaFotos areaId={a.id} fotos={a.fotos} />
          <AreaBloqueos areaId={a.id} />
        </div>
      )}
    </>
  );
}

function FormularioArea({ area, torres }: { area?: Area; torres: { id: string; nombre: string }[] }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [f, setF] = useState<Form>(() => formInicial(area));
  const [errores, setErrores] = useState<Partial<Record<CampoForm | "dias", string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((prev) => ({ ...prev, [k]: v }));
  const setDia = (i: number, cambio: Partial<Dia>) => setF((prev) => ({ ...prev, dias: prev.dias.map((d, j) => (j === i ? { ...d, ...cambio } : d)) }));

  const validar = (): Partial<Record<CampoForm | "dias", string>> => {
    const e: Partial<Record<CampoForm | "dias", string>> = {};
    if (!f.nombre.trim()) e.nombre = "Indique el nombre.";
    else if (f.nombre.trim().length > 80) e.nombre = "Máximo 80 caracteres.";
    if (!f.ubicacion.trim()) e.ubicacion = "Indique la ubicación.";
    else if (f.ubicacion.trim().length > 120) e.ubicacion = "Máximo 120 caracteres.";
    if (!esEntero(f.capacidad, RANGOS_AREA.capacidad.min, RANGOS_AREA.capacidad.max)) e.capacidad = `Entre ${RANGOS_AREA.capacidad.min} y ${RANGOS_AREA.capacidad.max} personas.`;
    if (f.alcance === "torre" && !f.torre_id) e.torre_id = "Elija la torre a la que pertenece el área.";
    if (!esEntero(f.plazo, RANGOS_AREA.plazo_cancelacion_horas.min, RANGOS_AREA.plazo_cancelacion_horas.max)) e.plazo = "Entre 1 y 168 horas.";
    const { min, max } = RANGOS_AREA.duracion;
    const dMin = Number(f.duracionMin);
    const dMax = Number(f.duracionMax);
    if (!esEntero(f.duracionMin, min, max) || dMin % 30 !== 0) e.duracionMin = "Entre 30 y 480 minutos, en múltiplos de 30.";
    if (!esEntero(f.duracionMax, min, max) || dMax % 30 !== 0) e.duracionMax = "Entre 30 y 480 minutos, en múltiplos de 30.";
    else if (dMin <= max && dMax < dMin) e.duracionMax = "Debe ser igual o mayor que la duración mínima.";
    if (f.dias.some((d) => d.activo && (!d.inicio || !d.fin || !enMalla(d.inicio) || !enMalla(d.fin) || minutos(d.fin) <= minutos(d.inicio)))) {
      e.dias = "Revise el horario: cada día abierto necesita una hora de fin posterior al inicio, en tramos de 30 minutos.";
    }
    return e;
  };

  const guardar = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setError(null);
    const e = validar();
    setErrores(e);
    if (Object.keys(e).length > 0) return;

    const horario: AreaHorarioEntrada[] = f.dias.flatMap((d, i) => (d.activo ? [{ dia_semana: i, hora_inicio: d.inicio, hora_fin: d.fin }] : []));
    const cuerpo: AreaEntrada = {
      nombre: f.nombre.trim(),
      descripcion: f.descripcion.trim() || null,
      ubicacion: f.ubicacion.trim(),
      capacidad: Number(f.capacidad),
      alcance: f.alcance,
      torre_id: f.alcance === "torre" ? f.torre_id : null,
      estado_operativo: f.estado_operativo as AreaEntrada["estado_operativo"],
      requiere_reserva: f.requiere_reserva,
      aprobacion: f.aprobacion as AreaEntrada["aprobacion"],
      plazo_cancelacion_horas: Number(f.plazo),
      duracion_min_minutos: Number(f.duracionMin),
      duracion_max_minutos: Number(f.duracionMax),
      condiciones_uso: f.condiciones.trim() || null,
      horario,
    };

    setGuardando(true);
    try {
      if (area) {
        await actualizarArea(area.id, cuerpo);
        await qc.invalidateQueries({ queryKey: clavesAreas.todas });
        toast.success("Área actualizada.");
      } else {
        const creada = await crearArea(cuerpo);
        await qc.invalidateQueries({ queryKey: clavesAreas.todas });
        toast.success("Área creada.");
        navigate(`/areas-comunes/${creada.id}`, { replace: true });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo guardar el área."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Tarjeta titulo="Datos del área" className="max-w-3xl">
      <form onSubmit={guardar} noValidate className="space-y-6 p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo id="nombre" label="Nombre" error={errores.nombre}>
            <Input id="nombre" value={f.nombre} maxLength={80} aria-invalid={!!errores.nombre} onChange={(e) => set("nombre", e.target.value)} />
          </Campo>
          <Campo id="ubicacion" label="Ubicación" error={errores.ubicacion} ayuda="Por ejemplo: piso 2, junto al ascensor.">
            <Input id="ubicacion" value={f.ubicacion} maxLength={120} aria-invalid={!!errores.ubicacion} onChange={(e) => set("ubicacion", e.target.value)} />
          </Campo>
        </div>

        <Campo id="descripcion" label="Descripción (opcional)">
          <Textarea id="descripcion" rows={2} value={f.descripcion} onChange={(e) => set("descripcion", e.target.value)} />
        </Campo>

        <div className="grid gap-5 sm:grid-cols-3">
          <Campo id="alcance" label="Alcance">
            <Select id="alcance" value={f.alcance} onChange={(e) => set("alcance", e.target.value as Form["alcance"])}>
              {Object.entries(ALCANCES).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </Select>
          </Campo>
          {f.alcance === "torre" && (
            <Campo id="torre_id" label="Torre" error={errores.torre_id}>
              <Select id="torre_id" value={f.torre_id} aria-invalid={!!errores.torre_id} onChange={(e) => set("torre_id", e.target.value)}>
                <option value="">Seleccione una torre</option>
                {torres.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </Select>
            </Campo>
          )}
          <Campo id="capacidad" label="Capacidad (personas)" error={errores.capacidad}>
            <Input id="capacidad" type="number" min={1} max={500} value={f.capacidad} aria-invalid={!!errores.capacidad} onChange={(e) => set("capacidad", e.target.value)} />
          </Campo>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Campo id="estado_operativo" label="Estado operativo" ayuda="Solo un área activa admite reservas.">
            <Select id="estado_operativo" value={f.estado_operativo} onChange={(e) => set("estado_operativo", e.target.value)}>
              {Object.entries(ESTADOS_OPERATIVOS).map(([v, e]) => (
                <option key={v} value={v}>
                  {e.texto}
                </option>
              ))}
            </Select>
          </Campo>
          <Campo id="aprobacion" label="Aprobación de reservas" ayuda="Automática por defecto. Manual exige que la administración apruebe cada reserva.">
            <Select id="aprobacion" value={f.aprobacion} disabled={!f.requiere_reserva} onChange={(e) => set("aprobacion", e.target.value)}>
              {Object.entries(APROBACIONES).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </Select>
          </Campo>
        </div>

        <label className="flex items-start gap-3 text-sm text-gray-800">
          <Checkbox checked={f.requiere_reserva} onCheckedChange={(v) => set("requiere_reserva", !!v)} className="mt-0.5" />
          <span>
            Requiere reserva
            <span className="block text-xs text-gray-500">Si no, es de libre acceso: el área solo informa su horario y condiciones.</span>
          </span>
        </label>

        {f.requiere_reserva && (
          <div className="grid gap-5 sm:grid-cols-3">
            <Campo id="plazo" label="Plazo de cancelación (horas)" error={errores.plazo} ayuda="Hasta este plazo el departamento cancela por sí mismo.">
              <Input id="plazo" type="number" min={1} max={168} value={f.plazo} aria-invalid={!!errores.plazo} onChange={(e) => set("plazo", e.target.value)} />
            </Campo>
            <Campo id="duracionMin" label="Duración mínima (min)" error={errores.duracionMin}>
              <Input id="duracionMin" type="number" min={30} max={480} step={30} value={f.duracionMin} aria-invalid={!!errores.duracionMin} onChange={(e) => set("duracionMin", e.target.value)} />
            </Campo>
            <Campo id="duracionMax" label="Duración máxima (min)" error={errores.duracionMax}>
              <Input id="duracionMax" type="number" min={30} max={480} step={30} value={f.duracionMax} aria-invalid={!!errores.duracionMax} onChange={(e) => set("duracionMax", e.target.value)} />
            </Campo>
          </div>
        )}

        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-semibold text-gray-800">Horario semanal</legend>
          {f.dias.map((d, i) => (
            <div key={DIAS[i]} className="grid items-center gap-3 sm:grid-cols-[9rem_auto_auto]">
              <label className="flex items-center gap-2 text-sm text-gray-800">
                <Checkbox checked={d.activo} onCheckedChange={(v) => setDia(i, { activo: !!v })} />
                {DIAS[i]}
              </label>
              <Input aria-label={`${DIAS[i]} desde`} type="time" step={1800} disabled={!d.activo} value={d.inicio} onChange={(e) => setDia(i, { inicio: e.target.value })} className="sm:w-36" />
              <Input aria-label={`${DIAS[i]} hasta`} type="time" step={1800} disabled={!d.activo} value={d.fin} onChange={(e) => setDia(i, { fin: e.target.value })} className="sm:w-36" />
            </div>
          ))}
          <ErrorFormulario mensaje={errores.dias ?? null} />
        </fieldset>

        <Campo id="condiciones" label="Condiciones de uso (opcional)">
          <Textarea id="condiciones" rows={3} value={f.condiciones} onChange={(e) => set("condiciones", e.target.value)} />
        </Campo>

        <ErrorFormulario mensaje={error} />
        <div className="flex justify-end">
          <Button type="submit" loading={guardando}>
            {area ? "Guardar cambios" : "Crear área"}
          </Button>
        </div>
      </form>
    </Tarjeta>
  );
}
