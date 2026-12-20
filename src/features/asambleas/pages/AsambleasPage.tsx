import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getEstructura } from "@/features/estructura/services/estructura.service";
import { ConMotivo, Confirmar, Modal } from "@/shared/components/app/Dialogos";
import { Campo, ErrorFormulario, Select, Textarea } from "@/shared/components/app/Formulario";
import { Encabezado, Etiqueta } from "@/shared/components/app/Pagina";
import { Tabla, type Columna } from "@/shared/components/app/Tabla";
import { formatFechaHora } from "@/shared/lib/formato";
import { getApiErrorDetails, getApiErrorMessage } from "@/shared/lib/http-error";
import {
  aLima,
  actualizarVotacion,
  anularVotacion,
  clavesVotaciones,
  crearVotacion,
  deLima,
  listarVotaciones,
  publicarVotacion,
} from "../services/asambleas.service";
import { estadoVotacion, textoAmbito, textoDecision, type Votacion, type VotacionEntrada } from "../types";

/** Asambleas: votaciones de los departamentos, mayoría simple sobre los votos emitidos (spec 018, D-136 a D-139). */
export default function AsambleasPage() {
  const qc = useQueryClient();
  const votaciones = useQuery({ queryKey: clavesVotaciones.todas, queryFn: listarVotaciones });
  const [editar, setEditar] = useState<Votacion | "nueva" | null>(null);
  const [ver, setVer] = useState<Votacion | null>(null);
  const [publicar, setPublicar] = useState<Votacion | null>(null);
  const [anular, setAnular] = useState<Votacion | null>(null);
  const refrescar = () => qc.invalidateQueries({ queryKey: clavesVotaciones.todas });

  const columnas: Columna<Votacion>[] = [
    {
      titulo: "Votación",
      celda: (v) => (
        <button type="button" className="text-left font-semibold text-gray-900 hover:text-brand-600" onClick={() => setVer(v)}>
          {v.titulo}
        </button>
      ),
    },
    { titulo: "Ámbito", celda: (v) => textoAmbito(v) },
    { titulo: "Plazo", celda: (v) => <span className="whitespace-nowrap text-[13px]">{formatFechaHora(v.abre_en)} – {formatFechaHora(v.cierra_en)}</span> },
    {
      titulo: "Participación",
      celda: (v) => (
        <span className="whitespace-nowrap">
          {v.votos_emitidos ?? 0} de {v.departamentos_habilitados ?? 0}
        </span>
      ),
    },
    {
      titulo: "Estado",
      celda: (v) => {
        const e = estadoVotacion(v.estado);
        return <Etiqueta tono={e.tono}>{e.texto}</Etiqueta>;
      },
    },
    { titulo: "Resultado", celda: (v) => (v.resultado ? textoDecision(v.resultado.decision) : <span className="text-gray-400">—</span>) },
    {
      titulo: "",
      celda: (v) => (
        <div className="flex justify-end gap-2">
          {v.estado === "borrador" && (
            <>
              <Button variant="outline" size="sm" onClick={() => setEditar(v)}>
                Editar
              </Button>
              <Button size="sm" onClick={() => setPublicar(v)}>
                Publicar
              </Button>
            </>
          )}
          {["borrador", "programada", "abierta"].includes(v.estado) && (
            <Button variant="outline" size="sm" onClick={() => setAnular(v)}>
              Anular
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <Encabezado
        titulo="Asambleas"
        descripcion="Votaciones de los departamentos. Un voto por departamento; el resultado se publica al cierre, por mayoría simple de los votos emitidos."
        acciones={<Button onClick={() => setEditar("nueva")}>Nueva votación</Button>}
      />
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <Tabla
          columnas={columnas}
          filas={votaciones.data}
          clave={(v) => v.id}
          cargando={votaciones.isPending}
          error={votaciones.isError ? votaciones.error : undefined}
          vacio="Aún no hay votaciones."
        />
      </div>

      {editar && <FormularioVotacion votacion={editar === "nueva" ? null : editar} onCerrar={() => setEditar(null)} />}
      {ver && <DetalleVotacion votacion={ver} onCerrar={() => setVer(null)} />}
      <Confirmar
        abierto={publicar !== null}
        onCerrar={() => setPublicar(null)}
        titulo="Publicar la votación"
        descripcion="Los departamentos del ámbito la verán y podrán votar dentro del plazo. Publicada, ya no se puede modificar."
        confirmar="Publicar"
        onConfirmar={async () => {
          await publicarVotacion(publicar!.id);
          refrescar();
          toast.success("Votación publicada.");
        }}
      />
      {anular && (
        <ConMotivo
          titulo="Anular la votación"
          descripcion="No tendrá resultado. Los departamentos verán el motivo."
          onCerrar={() => setAnular(null)}
          onConfirmar={async (motivo) => {
            await anularVotacion(anular.id, motivo);
            refrescar();
            toast.success("Votación anulada.");
          }}
        />
      )}
    </>
  );
}

function DetalleVotacion({ votacion: v, onCerrar }: { votacion: Votacion; onCerrar: () => void }) {
  const r = v.resultado;
  return (
    <Modal abierto onCerrar={onCerrar} titulo={v.titulo} descripcion={`${textoAmbito(v)} · ${formatFechaHora(v.abre_en)} – ${formatFechaHora(v.cierra_en)}`}>
      <p className="whitespace-pre-line text-sm text-gray-700">{v.resumen}</p>
      {v.motivo_anulacion && <p className="rounded-xl bg-error-50 px-3 py-2 text-sm text-error-700">Anulada: {v.motivo_anulacion}</p>}
      {r ? (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-gray-900">
            {textoDecision(r.decision)} · {r.votos} votos de {v.departamentos_habilitados} departamentos
          </p>
          {r.conteo.map((c) => (
            <div key={c.opcion_id} className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2 text-sm">
              <span className={c.opcion_id === r.ganadora_id ? "font-semibold text-success-700" : ""}>{c.texto}</span>
              <span className="font-mono">{c.votos}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-gray-500">
          Opciones: {v.opciones.map((o) => o.texto).join(" · ")}. {v.estado === "abierta" && `Han votado ${v.votos_emitidos} de ${v.departamentos_habilitados} departamentos.`}
        </p>
      )}
    </Modal>
  );
}

function FormularioVotacion({ votacion, onCerrar }: { votacion: Votacion | null; onCerrar: () => void }) {
  const qc = useQueryClient();
  const estructura = useQuery({ queryKey: ["estructura"], queryFn: getEstructura });
  const torres = estructura.data?.torres ?? [];
  const [titulo, setTitulo] = useState(votacion?.titulo ?? "");
  const [resumen, setResumen] = useState(votacion?.resumen ?? "");
  const [tipo, setTipo] = useState(votacion?.tipo ?? "si_no");
  const [ambito, setAmbito] = useState(votacion?.ambito ?? "condominio");
  const [torre, setTorre] = useState(votacion?.torre_id ?? "");
  const [piso, setPiso] = useState(votacion?.piso ? String(votacion.piso) : "");
  const [abre, setAbre] = useState(votacion ? aLima(votacion.abre_en) : "");
  const [cierra, setCierra] = useState(votacion ? aLima(votacion.cierra_en) : "");
  const [opciones, setOpciones] = useState<string[]>(votacion?.tipo === "opciones" ? votacion.opciones.map((o) => o.texto) : ["", ""]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const torreElegida = torres.find((t) => t.id === torre);

  const guardar = useMutation({
    mutationFn: () => {
      const datos: VotacionEntrada = {
        titulo: titulo.trim(),
        resumen: resumen.trim(),
        tipo,
        ambito,
        torre_id: ambito === "condominio" ? null : torre,
        piso: ambito === "piso" ? Number(piso) : null,
        abre_en: deLima(abre),
        cierra_en: deLima(cierra),
        opciones: tipo === "opciones" ? opciones.map((o) => o.trim()) : null,
      };
      return votacion ? actualizarVotacion(votacion.id, datos) : crearVotacion(datos);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clavesVotaciones.todas });
      toast.success("Borrador guardado. Publíquelo cuando esté listo.");
      onCerrar();
    },
    onError: (e) => {
      setErrores(getApiErrorDetails(e));
      setError(getApiErrorMessage(e, "No se pudo guardar la votación."));
    },
  });

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={votacion ? "Editar votación" : "Nueva votación"}
      descripcion="Se guarda como borrador. Explique en el resumen qué se vota y sus consecuencias."
      ancho="lg"
      onSubmit={(e) => {
        e.preventDefault();
        const loc: Record<string, string> = {};
        if (!titulo.trim()) loc.titulo = "Requerido";
        if (!resumen.trim()) loc.resumen = "Requerido";
        if (ambito !== "condominio" && !torre) loc.torre_id = "Requerido";
        if (ambito === "piso" && !piso) loc.piso = "Requerido";
        if (!abre) loc.abre_en = "Requerido";
        if (!cierra) loc.cierra_en = "Requerido";
        else if (abre && cierra <= abre) loc.cierra_en = "Debe ser posterior a la apertura";
        if (tipo === "opciones" && opciones.filter((o) => o.trim()).length < 2) loc.opciones = "Indique al menos dos opciones";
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
            Guardar borrador
          </Button>
        </>
      }
    >
      <Campo id="titulo" label="Título" error={errores.titulo}>
        <Input id="titulo" maxLength={150} value={titulo} onChange={(e) => setTitulo(e.target.value)} autoFocus />
      </Campo>
      <Campo id="resumen" label="Resumen de lo que se vota" error={errores.resumen}>
        <Textarea id="resumen" rows={5} maxLength={5000} value={resumen} onChange={(e) => setResumen(e.target.value)} />
      </Campo>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo id="tipo" label="Tipo">
          <Select id="tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="si_no">Sí / No (A favor, En contra, Abstención)</option>
            <option value="opciones">Una entre varias opciones</option>
          </Select>
        </Campo>
        <Campo id="ambito" label="Votan">
          <Select id="ambito" value={ambito} onChange={(e) => setAmbito(e.target.value)}>
            <option value="condominio">Todo el condominio</option>
            <option value="torre">Una torre</option>
            <option value="piso">Un piso de una torre</option>
          </Select>
        </Campo>
        {ambito !== "condominio" && (
          <Campo id="torre_id" label="Torre" error={errores.torre_id}>
            <Select id="torre_id" value={torre} onChange={(e) => setTorre(e.target.value)}>
              <option value="">Seleccione…</option>
              {torres.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre}
                </option>
              ))}
            </Select>
          </Campo>
        )}
        {ambito === "piso" && (
          <Campo id="piso" label="Piso" error={errores.piso}>
            <Select id="piso" value={piso} onChange={(e) => setPiso(e.target.value)}>
              <option value="">Seleccione…</option>
              {Array.from({ length: torreElegida?.pisos ?? 0 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </Campo>
        )}
        <Campo id="abre_en" label="Abre (hora de Lima)" error={errores.abre_en}>
          <Input id="abre_en" type="datetime-local" value={abre} onChange={(e) => setAbre(e.target.value)} />
        </Campo>
        <Campo id="cierra_en" label="Cierra (hora de Lima)" error={errores.cierra_en}>
          <Input id="cierra_en" type="datetime-local" min={abre} value={cierra} onChange={(e) => setCierra(e.target.value)} />
        </Campo>
      </div>
      {tipo === "opciones" && (
        <Campo id="opciones" label="Opciones" error={errores.opciones} ayuda="Entre 2 y 10. Gana la de más votos; un empate no tiene ganadora.">
          <div className="space-y-2">
            {opciones.map((o, i) => (
              <div key={i} className="flex gap-2">
                <Input aria-label={`Opción ${i + 1}`} maxLength={200} value={o} onChange={(e) => setOpciones(opciones.map((x, j) => (j === i ? e.target.value : x)))} />
                {opciones.length > 2 && (
                  <Button type="button" variant="outline" onClick={() => setOpciones(opciones.filter((_, j) => j !== i))}>
                    Quitar
                  </Button>
                )}
              </div>
            ))}
            {opciones.length < 10 && (
              <Button type="button" variant="outline" size="sm" onClick={() => setOpciones([...opciones, ""])}>
                Agregar opción
              </Button>
            )}
          </div>
        </Campo>
      )}
      <ErrorFormulario mensaje={error} />
    </Modal>
  );
}
