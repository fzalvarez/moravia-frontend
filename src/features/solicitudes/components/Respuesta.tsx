import { useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileIcon, UploadIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Campo, ErrorFormulario, Textarea } from "@/shared/components/app/Formulario";
import { useIdempotencia } from "@/shared/hooks/useIdempotencia";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { clavesSolicitudes, obtenerConfiguracion, responderSolicitud } from "../services/solicitudes.service";
import { TAMANO_MAX_ADJUNTO, TIPOS_ADJUNTO } from "../types";

const CUERPO_MAX = 2000;
const MAX_ADJUNTOS_DEFECTO = 3;

/** Respuesta de la administración con adjuntos. El límite lo fija la configuración del condominio. */
export function Respuesta({ solicitudId }: { solicitudId: string }) {
  const qc = useQueryClient();
  const { clave, renovar } = useIdempotencia();
  const config = useQuery({ queryKey: clavesSolicitudes.configuracion, queryFn: obtenerConfiguracion });
  const maxAdjuntos = config.data?.max_adjuntos_mensaje ?? MAX_ADJUNTOS_DEFECTO;
  const [cuerpo, setCuerpo] = useState("");
  const [archivos, setArchivos] = useState<File[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const errorArchivos =
    archivos.length > maxAdjuntos
      ? `Máximo ${maxAdjuntos} adjuntos por mensaje.`
      : archivos.some((a) => a.size > TAMANO_MAX_ADJUNTO)
        ? "Algún archivo supera los 10 MB."
        : null;

  const agregar = (lista: FileList | null) => {
    if (!lista) return;
    // Se copia antes de vaciar el input: el actualizador de React puede ejecutarse después.
    const nuevos = Array.from(lista);
    setArchivos((actuales) => [...actuales, ...nuevos]);
    if (input.current) input.current.value = "";
  };

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!cuerpo.trim()) {
      setError("Escriba la respuesta antes de enviarla.");
      return;
    }
    setEnviando(true);
    try {
      await responderSolicitud(solicitudId, { cuerpo: cuerpo.trim(), archivos, clave_idempotencia: clave });
      setCuerpo("");
      setArchivos([]);
      renovar();
      qc.invalidateQueries({ queryKey: clavesSolicitudes.todas });
      toast.success("Respuesta enviada.");
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo enviar la respuesta."));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <Campo id="respuesta" label="Respuesta" ayuda={`${cuerpo.length}/${CUERPO_MAX}`}>
        <Textarea id="respuesta" rows={4} maxLength={CUERPO_MAX} value={cuerpo} onChange={(e) => setCuerpo(e.target.value)} />
      </Campo>

      <div className="space-y-2">
        {archivos.map((a, i) => (
          <div key={`${a.name}-${i}`} className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm">
            <FileIcon className="size-4 text-gray-400 shrink-0" />
            <span className="flex-1 min-w-0 truncate">{a.name}</span>
            <Button type="button" size="icon-sm" variant="ghost" aria-label={`Quitar ${a.name}`} onClick={() => setArchivos((s) => s.filter((_, j) => j !== i))}>
              <XIcon className="size-3.5" />
            </Button>
          </div>
        ))}
        <input ref={input} type="file" multiple accept={TIPOS_ADJUNTO} className="hidden" onChange={(e) => agregar(e.target.files)} />
        <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()}>
          <UploadIcon className="size-4" /> Adjuntar archivo
        </Button>
        <p className="text-[12px] text-gray-400">
          PDF, JPEG o PNG, hasta 10 MB cada uno. Máximo {maxAdjuntos} por mensaje.
        </p>
        {errorArchivos && <p className="text-[13px] text-error-600">{errorArchivos}</p>}
      </div>

      <ErrorFormulario mensaje={error} />
      <div className="flex justify-end">
        <Button type="submit" loading={enviando} disabled={!!errorArchivos}>
          Enviar respuesta
        </Button>
      </div>
    </form>
  );
}
