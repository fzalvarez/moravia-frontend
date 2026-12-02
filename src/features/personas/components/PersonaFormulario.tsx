import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/shared/components/app/Dialogos";
import { ErrorFormulario } from "@/shared/components/app/Formulario";
import { aplicarErroresApi } from "@/shared/lib/formularios";
import { actualizarPersona, clavesPersonas, crearPersona, type Persona } from "../services/personas.service";
import { CamposPersona } from "./PersonaCampos";
import { datosPersona, esquemaPersona, type ValoresPersona } from "../validation/persona.schema";

type Props = { persona?: Persona; abierto: boolean; onCerrar: () => void; onGuardada?: (p: Persona) => void };

export function PersonaFormulario({ persona, abierto, onCerrar, onGuardada }: Props) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ValoresPersona>({
    resolver: zodResolver(esquemaPersona),
    values: {
      nombres: persona?.nombres ?? "",
      apellidos: persona?.apellidos ?? "",
      tipo_documento: persona?.tipo_documento ?? "",
      numero_documento: persona?.numero_documento ?? "",
      telefono: persona?.telefono ?? "",
      correo: persona?.correo ?? "",
    },
  });
  const guardar = useMutation({
    mutationFn: (v: ValoresPersona) => {
      const datos = datosPersona(v);
      return persona ? actualizarPersona(persona.id, datos) : crearPersona(datos);
    },
    onSuccess: (p) => {
      qc.setQueryData(clavesPersonas.una(p.id), p);
      qc.invalidateQueries({ queryKey: ["personas", "lista"] });
      toast.success(persona ? "Persona actualizada." : "Persona registrada.");
      onGuardada?.(p);
      cerrar();
    },
    onError: (e) => setError(aplicarErroresApi(e, form.setError)),
  });
  const cerrar = () => {
    setError(null);
    form.reset();
    onCerrar();
  };

  return (
    <Modal
      abierto={abierto}
      onCerrar={cerrar}
      titulo={persona ? "Editar persona" : "Nueva persona"}
      onSubmit={form.handleSubmit((v) => {
        setError(null);
        guardar.mutate(v);
      })}
      pie={
        <>
          <Button type="button" variant="outline" onClick={cerrar} disabled={guardar.isPending}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            Guardar
          </Button>
        </>
      }
    >
      <CamposPersona form={form} tipoActual={persona?.tipo_documento} />
      <ErrorFormulario mensaje={error} />
    </Modal>
  );
}
