import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Confirmar } from "@/shared/components/app/Dialogos";
import { ErrorFormulario } from "@/shared/components/app/Formulario";
import { Tarjeta } from "@/shared/components/app/Pagina";
import { getApiErrorMessage } from "@/shared/lib/http-error";
import { clavesAreas, descargarFotoArea, quitarFotoArea, subirFotoArea } from "../services/areas.service";
import type { FotoArea } from "../types";

/** Máximo de fotografías por área (la API lo valida con FOTO_LIMITE). */
const MAX_FOTOS = 5;

export function AreaFotos({ areaId, fotos }: { areaId: string; fotos: FotoArea[] }) {
  const qc = useQueryClient();
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quitar, setQuitar] = useState<FotoArea | null>(null);

  const refrescar = () => qc.invalidateQueries({ queryKey: clavesAreas.todas });

  const subir = async (archivo: File) => {
    setError(null);
    setSubiendo(true);
    try {
      await subirFotoArea(areaId, archivo);
      await refrescar();
      toast.success("Fotografía añadida.");
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo añadir la fotografía."));
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <Tarjeta
      titulo="Fotografías"
      acciones={<span className="text-[12px] text-gray-400">{fotos.length} de {MAX_FOTOS}</span>}
      className="max-w-3xl"
    >
      <div className="space-y-4 p-5">
        {fotos.length === 0 && <p className="text-sm text-gray-500">Sin fotografías. Se admiten JPEG o PNG de hasta 10 MB.</p>}
        {fotos.length > 0 && (
          <ul className="divide-y divide-gray-100">
            {fotos.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="truncate text-sm text-gray-800">{f.nombre_archivo}</span>
                <span className="flex shrink-0 gap-3">
                  <button type="button" className="text-sm font-semibold text-brand-600 hover:underline" onClick={() => descargarFotoArea(f)}>
                    Ver
                  </button>
                  <button type="button" className="text-sm font-semibold text-error-600 hover:underline" onClick={() => setQuitar(f)}>
                    Quitar
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <Input
          type="file"
          accept="image/jpeg,image/png"
          aria-label="Añadir fotografía"
          disabled={subiendo || fotos.length >= MAX_FOTOS}
          onChange={(e) => {
            const archivo = e.target.files?.[0];
            e.target.value = "";
            if (archivo) void subir(archivo);
          }}
        />
        <ErrorFormulario mensaje={error} />
      </div>

      <Confirmar
        abierto={quitar !== null}
        onCerrar={() => setQuitar(null)}
        titulo="Quitar fotografía"
        descripcion={quitar ? `Se quitará «${quitar.nombre_archivo}» del área.` : ""}
        confirmar="Quitar"
        onConfirmar={async () => {
          if (!quitar) return;
          await quitarFotoArea(areaId, quitar.id);
          await refrescar();
          setQuitar(null);
          toast.success("Fotografía quitada.");
        }}
      />
    </Tarjeta>
  );
}
