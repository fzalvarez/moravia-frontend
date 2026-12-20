import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listarConceptos } from "@/features/configuracion/services/conceptos.service";
import { listarTodosDepartamentos } from "@/features/departamentos/services/departamentos.service";
import { listarPeriodos } from "@/features/periodos/services/periodos.service";
import { Confirmar, Modal } from "@/shared/components/app/Dialogos";
import { Campo, ErrorFormulario, Select } from "@/shared/components/app/Formulario";
import { Encabezado, Etiqueta, Pestanas } from "@/shared/components/app/Pagina";
import { Tabla, type Columna } from "@/shared/components/app/Tabla";
import { useIdempotencia } from "@/shared/hooks/useIdempotencia";
import { usePermisos } from "@/shared/hooks/usePermisos";
import { nombrePeriodo } from "@/shared/lib/formato";
import { getApiErrorDetails, getApiErrorMessage } from "@/shared/lib/http-error";
import {
  clavesContometros,
  confirmarLectura,
  crearMedidor,
  descartarLectura,
  desactivarMedidor,
  listarLecturas,
  listarMedidores,
  registrarLectura,
  urlFotoLectura,
  type FiltroLecturas,
} from "../services/contometros.service";
import { estadoLectura, type LecturaMedidor, type Medidor } from "../types";

type Pestana = "lecturas" | "medidores";

const sinDato = <span className="text-gray-400">—</span>;
const lecturaTexto = (v: string | null | undefined, unidad?: string | null) =>
  v == null ? sinDato : <span className="font-mono text-[13px] whitespace-nowrap">{Number(v).toLocaleString("es-PE", { maximumFractionDigits: 3 })}{unidad ? ` ${unidad}` : ""}</span>;

/** Contómetros: lecturas con foto de los medidores de consumo y su confirmación (spec 017, D-124, D-132). */
export default function ContometrosPage() {
  const permisos = usePermisos();
  const gestiona = permisos.puede("contometros.gestionar");
  const [pestana, setPestana] = useState<Pestana>("lecturas");
  const [registrar, setRegistrar] = useState(false);
  const [confirmar, setConfirmar] = useState<LecturaMedidor | null>(null);

  return (
    <>
      <Encabezado
        titulo="Contómetros"
        descripcion="Lecturas de los medidores de agua, luz o gas, con foto. La lectura automática se confirma antes de usarse."
        acciones={<Button onClick={() => setRegistrar(true)}>Registrar lectura</Button>}
      />
      {gestiona && (
        <Pestanas
          valor={pestana}
          onChange={setPestana}
          opciones={[
            { valor: "lecturas", label: "Lecturas" },
            { valor: "medidores", label: "Medidores" },
          ]}
        />
      )}
      {pestana === "lecturas" || !gestiona ? <Lecturas onConfirmar={setConfirmar} /> : <Medidores />}
      {registrar && (
        <FormularioLectura
          onCerrar={() => setRegistrar(false)}
          onPropuesta={(l) => {
            setRegistrar(false);
            setConfirmar(l);
          }}
        />
      )}
      {confirmar && <FormularioConfirmacion lectura={confirmar} onCerrar={() => setConfirmar(null)} />}
    </>
  );
}

function Lecturas({ onConfirmar }: { onConfirmar: (l: LecturaMedidor) => void }) {
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<FiltroLecturas>({ estado: "propuesta" });
  const [foto, setFoto] = useState<LecturaMedidor | null>(null);
  const [descartar, setDescartar] = useState<LecturaMedidor | null>(null);
  const lecturas = useQuery({ queryKey: clavesContometros.lecturas(filtro), queryFn: () => listarLecturas(filtro) });
  const periodos = useQuery({ queryKey: ["periodos"], queryFn: listarPeriodos });
  const departamentos = useQuery({ queryKey: ["departamentos", "activos"], queryFn: () => listarTodosDepartamentos(true) });

  const columnas: Columna<LecturaMedidor>[] = [
    { titulo: "Periodo", celda: (l) => <span className="whitespace-nowrap">{nombrePeriodo(l.anio, l.mes)}</span> },
    { titulo: "Departamento", celda: (l) => <span className="font-mono text-[13px]">{l.departamento_codigo}</span> },
    { titulo: "Concepto", celda: (l) => l.concepto_nombre },
    { titulo: "Origen", celda: (l) => (l.origen === "foto" ? "Automática" : "Manual") },
    {
      titulo: "Lectura",
      celda: (l) => (
        <div>
          {lecturaTexto(l.valor, l.unidad_consumo)}
          {l.valor_ia != null && l.valor != null && Number(l.valor_ia) !== Number(l.valor) && (
            <div className="text-xs text-gray-500">IA: {Number(l.valor_ia).toLocaleString("es-PE", { maximumFractionDigits: 3 })}</div>
          )}
        </div>
      ),
    },
    { titulo: "Anterior", celda: (l) => lecturaTexto(l.lectura_anterior) },
    { titulo: "Consumo", celda: (l) => lecturaTexto(l.consumo, l.unidad_consumo) },
    {
      titulo: "Estado",
      celda: (l) => {
        const e = estadoLectura(l.estado);
        return <Etiqueta tono={e.tono}>{e.texto}</Etiqueta>;
      },
    },
    {
      titulo: "",
      celda: (l) => (
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setFoto(l)}>
            Foto
          </Button>
          {l.estado === "propuesta" && (
            <>
              <Button size="sm" onClick={() => onConfirmar(l)}>
                Confirmar
              </Button>
              <Button variant="outline" size="sm" onClick={() => setDescartar(l)}>
                Descartar
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Select aria-label="Filtrar por estado" value={filtro.estado ?? ""} onChange={(e) => setFiltro({ ...filtro, estado: e.target.value || undefined })}>
          <option value="propuesta">Por confirmar</option>
          <option value="confirmada">Confirmadas</option>
          <option value="descartada">Descartadas</option>
          <option value="reemplazada">Reemplazadas</option>
          <option value="">Todas</option>
        </Select>
        <Select aria-label="Filtrar por periodo" value={filtro.periodo_id ?? ""} onChange={(e) => setFiltro({ ...filtro, periodo_id: e.target.value || undefined })}>
          <option value="">Todos los periodos</option>
          {(periodos.data ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {nombrePeriodo(p.anio, p.mes)}
            </option>
          ))}
        </Select>
        <Select aria-label="Filtrar por departamento" value={filtro.departamento_id ?? ""} onChange={(e) => setFiltro({ ...filtro, departamento_id: e.target.value || undefined })}>
          <option value="">Todos los departamentos</option>
          {(departamentos.data ?? []).map((d) => (
            <option key={d.id} value={d.id}>
              {d.codigo}
            </option>
          ))}
        </Select>
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <Tabla
          columnas={columnas}
          filas={lecturas.data}
          clave={(l) => l.id}
          cargando={lecturas.isPending}
          error={lecturas.isError ? lecturas.error : undefined}
          vacio="No hay lecturas con este filtro."
        />
      </div>
      {foto && (
        <Modal abierto onCerrar={() => setFoto(null)} titulo={`Foto · ${foto.departamento_codigo} · ${foto.concepto_nombre}`} descripcion={nombrePeriodo(foto.anio, foto.mes)}>
          <FotoLectura id={foto.id} />
        </Modal>
      )}
      <Confirmar
        abierto={descartar !== null}
        onCerrar={() => setDescartar(null)}
        titulo="Descartar la lectura"
        descripcion="La lectura propuesta no se usará. Puede registrar otra con una foto nueva."
        confirmar="Descartar"
        peligro
        onConfirmar={async () => {
          await descartarLectura(descartar!.id);
          qc.invalidateQueries({ queryKey: clavesContometros.todas });
          toast.success("Lectura descartada.");
        }}
      />
    </>
  );
}

function FotoLectura({ id }: { id: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let actual: string | null = null;
    let vigente = true;
    urlFotoLectura(id)
      .then((u) => {
        actual = u;
        if (vigente) setUrl(u);
        else URL.revokeObjectURL(u);
      })
      .catch((e) => vigente && setError(getApiErrorMessage(e, "No se pudo cargar la foto.")));
    return () => {
      vigente = false;
      if (actual) URL.revokeObjectURL(actual);
    };
  }, [id]);
  if (error) return <ErrorFormulario mensaje={error} />;
  if (!url) return <div className="h-64 animate-pulse rounded-xl bg-gray-100" />;
  return <img src={url} alt="Foto del medidor" className="max-h-[60vh] w-full rounded-xl object-contain bg-gray-50" />;
}

function FormularioLectura({ onCerrar, onPropuesta }: { onCerrar: () => void; onPropuesta: (l: LecturaMedidor) => void }) {
  const qc = useQueryClient();
  const { clave, renovar } = useIdempotencia();
  const periodos = useQuery({ queryKey: ["periodos"], queryFn: listarPeriodos });
  const medidores = useQuery({ queryKey: clavesContometros.medidores(false), queryFn: () => listarMedidores(false) });
  const abiertos = (periodos.data ?? []).filter((p) => p.estado === "abierto");
  const [periodo, setPeriodo] = useState("");
  const [medidor, setMedidor] = useState("");
  const [origen, setOrigen] = useState<"foto" | "manual">("foto");
  const [valor, setValor] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const periodoElegido = periodo || abiertos[0]?.id || "";

  const guardar = useMutation({
    mutationFn: () =>
      registrarLectura({ medidor_id: medidor, periodo_id: periodoElegido, origen, valor: origen === "manual" ? valor.trim() : undefined, foto: foto!, clave_idempotencia: clave }),
    onSuccess: (l) => {
      renovar();
      qc.invalidateQueries({ queryKey: clavesContometros.todas });
      if (l.estado === "propuesta") {
        toast.info(l.valor ? "Revise la lectura propuesta y confírmela." : "No se pudo leer la foto: ingrese el valor y confírmelo.");
        onPropuesta(l);
      } else {
        toast.success(`Lectura registrada para el departamento ${l.departamento_codigo}.`);
        onCerrar();
      }
    },
    onError: (e) => {
      setErrores(getApiErrorDetails(e));
      setError(getApiErrorMessage(e, "No se pudo registrar la lectura."));
    },
  });

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo="Registrar lectura"
      descripcion="Tome la foto del medidor. La lectura automática se revisa antes de confirmarse; la manual se confirma al guardarla."
      ancho="sm"
      onSubmit={(e) => {
        e.preventDefault();
        const loc: Record<string, string> = {};
        if (!periodoElegido) loc.periodo_id = "No hay periodos abiertos";
        if (!medidor) loc.medidor_id = "Requerido";
        if (!foto) loc.foto = "La foto es obligatoria";
        if (origen === "manual" && !valor.trim()) loc.valor = "Indique la lectura";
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
            {origen === "foto" ? "Leer foto" : "Registrar"}
          </Button>
        </>
      }
    >
      <Campo id="periodo_id" label="Periodo" error={errores.periodo_id}>
        <Select id="periodo_id" value={periodoElegido} onChange={(e) => setPeriodo(e.target.value)}>
          {abiertos.length === 0 && <option value="">Sin periodos abiertos</option>}
          {abiertos.map((p) => (
            <option key={p.id} value={p.id}>
              {nombrePeriodo(p.anio, p.mes)}
            </option>
          ))}
        </Select>
      </Campo>
      <Campo id="medidor_id" label="Medidor" error={errores.medidor_id}>
        <Select id="medidor_id" value={medidor} onChange={(e) => setMedidor(e.target.value)} autoFocus>
          <option value="">Seleccione…</option>
          {(medidores.data ?? []).map((m) => (
            <option key={m.id} value={m.id}>
              {m.departamento_codigo} · {m.concepto_nombre}
              {m.numero_serie ? ` · ${m.numero_serie}` : ""}
            </option>
          ))}
        </Select>
      </Campo>
      <Campo id="origen" label="Lectura">
        <Select id="origen" value={origen} onChange={(e) => setOrigen(e.target.value as "foto" | "manual")}>
          <option value="foto">Automática, desde la foto</option>
          <option value="manual">Manual</option>
        </Select>
      </Campo>
      <Campo id="foto" label="Foto del medidor" error={errores.foto} ayuda="JPEG o PNG.">
        <Input id="foto" type="file" accept="image/jpeg,image/png" capture="environment" onChange={(e) => setFoto(e.target.files?.[0] ?? null)} />
      </Campo>
      {origen === "manual" && (
        <Campo id="valor" label="Lectura del medidor" error={errores.valor}>
          <Input id="valor" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0.000" />
        </Campo>
      )}
      <ErrorFormulario mensaje={error} />
    </Modal>
  );
}

function FormularioConfirmacion({ lectura, onCerrar }: { lectura: LecturaMedidor; onCerrar: () => void }) {
  const qc = useQueryClient();
  const [valor, setValor] = useState(lectura.valor ?? "");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const guardar = useMutation({
    mutationFn: () => confirmarLectura(lectura.id, valor.trim()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clavesContometros.todas });
      toast.success("Lectura confirmada.");
      onCerrar();
    },
    onError: (e) => {
      setErrores(getApiErrorDetails(e));
      setError(getApiErrorMessage(e, "No se pudo confirmar la lectura."));
    },
  });
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo="Confirmar lectura"
      descripcion={`Departamento ${lectura.departamento_codigo} · ${lectura.concepto_nombre} · ${nombrePeriodo(lectura.anio, lectura.mes)}. Compare con la foto y corrija si hace falta.`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!valor.trim()) return setErrores({ valor: "Indique la lectura" });
        setErrores({});
        setError(null);
        guardar.mutate();
      }}
      pie={
        <>
          <Button type="button" variant="outline" onClick={onCerrar} disabled={guardar.isPending}>
            Después
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            Confirmar
          </Button>
        </>
      }
    >
      <FotoLectura id={lectura.id} />
      <Campo
        id="valor"
        label={`Lectura${lectura.unidad_consumo ? ` (${lectura.unidad_consumo})` : ""}`}
        error={errores.valor}
        ayuda={lectura.valor_ia ? `Leído automáticamente: ${lectura.valor_ia}` : "La lectura automática no pudo leer la foto."}
      >
        <Input id="valor" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} autoFocus />
      </Campo>
      <ErrorFormulario mensaje={error} />
    </Modal>
  );
}

function Medidores() {
  const qc = useQueryClient();
  const [inactivos, setInactivos] = useState(false);
  const [nuevo, setNuevo] = useState(false);
  const [desactivar, setDesactivar] = useState<Medidor | null>(null);
  const medidores = useQuery({ queryKey: clavesContometros.medidores(inactivos), queryFn: () => listarMedidores(inactivos) });

  const columnas: Columna<Medidor>[] = [
    { titulo: "Departamento", celda: (m) => <span className="font-mono text-[13px]">{m.departamento_codigo}</span> },
    { titulo: "Concepto", celda: (m) => m.concepto_nombre },
    { titulo: "N.º de serie", celda: (m) => m.numero_serie ?? sinDato },
    { titulo: "Lectura inicial", celda: (m) => lecturaTexto(m.lectura_inicial, m.unidad_consumo) },
    { titulo: "Estado", celda: (m) => (m.activo ? <Etiqueta tono="verde">Activo</Etiqueta> : <Etiqueta>Desactivado</Etiqueta>) },
    {
      titulo: "",
      celda: (m) =>
        m.activo ? (
          <Button variant="outline" size="sm" onClick={() => setDesactivar(m)}>
            Desactivar
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-600">
          <input type="checkbox" checked={inactivos} onChange={(e) => setInactivos(e.target.checked)} />
          Mostrar desactivados
        </label>
        <Button variant="outline" onClick={() => setNuevo(true)}>
          Nuevo medidor
        </Button>
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <Tabla
          columnas={columnas}
          filas={medidores.data}
          clave={(m) => m.id}
          cargando={medidores.isPending}
          error={medidores.isError ? medidores.error : undefined}
          vacio="No hay medidores registrados."
        />
      </div>
      {nuevo && <FormularioMedidor onCerrar={() => setNuevo(false)} />}
      <Confirmar
        abierto={desactivar !== null}
        onCerrar={() => setDesactivar(null)}
        titulo="Desactivar el medidor"
        descripcion="Sus lecturas se conservan. Para cambiar el medidor, desactívelo y registre el nuevo con su lectura inicial."
        confirmar="Desactivar"
        peligro
        onConfirmar={async () => {
          await desactivarMedidor(desactivar!.id);
          qc.invalidateQueries({ queryKey: clavesContometros.todas });
          toast.success("Medidor desactivado.");
        }}
      />
    </>
  );
}

function FormularioMedidor({ onCerrar }: { onCerrar: () => void }) {
  const qc = useQueryClient();
  const departamentos = useQuery({ queryKey: ["departamentos", "activos"], queryFn: () => listarTodosDepartamentos(true) });
  const conceptos = useQuery({ queryKey: ["conceptos", true], queryFn: () => listarConceptos(true) });
  const [departamento, setDepartamento] = useState("");
  const [concepto, setConcepto] = useState("");
  const [inicial, setInicial] = useState("0");
  const [serie, setSerie] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const guardar = useMutation({
    mutationFn: () => crearMedidor({ departamento_id: departamento, concepto_id: concepto, lectura_inicial: inicial.trim(), numero_serie: serie.trim() || undefined }),
    onSuccess: (m) => {
      qc.invalidateQueries({ queryKey: clavesContometros.todas });
      toast.success(`Medidor de ${m.concepto_nombre} registrado para el departamento ${m.departamento_codigo}.`);
      onCerrar();
    },
    onError: (e) => {
      setErrores(getApiErrorDetails(e));
      setError(getApiErrorMessage(e, "No se pudo registrar el medidor."));
    },
  });
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo="Nuevo medidor"
      descripcion="Un medidor activo por departamento y concepto de consumo."
      ancho="sm"
      onSubmit={(e) => {
        e.preventDefault();
        const loc: Record<string, string> = {};
        if (!departamento) loc.departamento_id = "Requerido";
        if (!concepto) loc.concepto_id = "Requerido";
        if (!inicial.trim()) loc.lectura_inicial = "Requerido";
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
      <Campo id="concepto_id" label="Concepto de consumo" error={errores.concepto_id}>
        <Select id="concepto_id" value={concepto} onChange={(e) => setConcepto(e.target.value)}>
          <option value="">Seleccione…</option>
          {(conceptos.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </Select>
      </Campo>
      <Campo id="lectura_inicial" label="Lectura inicial" error={errores.lectura_inicial} ayuda="Lo que marca el medidor al registrarlo.">
        <Input id="lectura_inicial" inputMode="decimal" value={inicial} onChange={(e) => setInicial(e.target.value)} />
      </Campo>
      <Campo id="numero_serie" label="N.º de serie (opcional)" error={errores.numero_serie}>
        <Input id="numero_serie" maxLength={50} value={serie} onChange={(e) => setSerie(e.target.value)} />
      </Campo>
      <ErrorFormulario mensaje={error} />
    </Modal>
  );
}
