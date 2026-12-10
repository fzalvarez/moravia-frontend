import { toast } from "sonner";
import { FileIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatFechaHora } from "@/shared/lib/formato";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { descargarAdjunto } from "../services/solicitudes.service";
import type { MensajeSolicitud } from "../types";

const kb = (n: number) => (n < 1024 * 1024 ? `${Math.ceil(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/** Mensajes de una solicitud en orden cronológico. La descripción inicial es el primero. */
export function Hilo({ mensajes }: { mensajes: MensajeSolicitud[] }) {
  return (
    <ol className="space-y-3">
      {mensajes.map((m) => {
        const administracion = m.autor === "administracion";
        return (
          <li key={m.id} className={cn("rounded-xl border p-4 space-y-2", administracion ? "border-brand-100 bg-brand-50/40" : "border-gray-200 bg-white")}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-gray-500">
              <span className="font-semibold text-gray-800">{administracion ? "Administración" : (m.remitente_nombre ?? "Departamento")}</span>
              <time dateTime={m.creado_en}>{formatFechaHora(m.creado_en)}</time>
            </div>
            <p className="text-sm text-gray-700 whitespace-pre-line break-words">{m.cuerpo}</p>
            {m.adjuntos.length > 0 && (
              <ul className="space-y-1.5">
                {m.adjuntos.map((a) => (
                  <li key={a.id} className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
                    <FileIcon className="size-4 text-gray-400 shrink-0" />
                    <button
                      type="button"
                      onClick={() => descargarAdjunto(a).catch((e) => toast.error(getApiErrorMessage(e, "No se pudo descargar el archivo.")))}
                      className="flex-1 min-w-0 truncate text-left font-medium text-brand-600 hover:underline"
                    >
                      {a.nombre_archivo}
                    </button>
                    <span className="text-[12px] text-gray-400 whitespace-nowrap">{kb(a.tamano)}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
