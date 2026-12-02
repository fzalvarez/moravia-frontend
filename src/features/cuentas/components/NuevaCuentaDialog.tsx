import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Buscador } from "@/shared/components/app/Buscador";
import { CodigoActivacion, Modal } from "@/shared/components/app/Dialogos";
import { Campo, ErrorFormulario } from "@/shared/components/app/Formulario";
import { getApiErrorDetails, getApiErrorMessage } from "@/shared/lib/http-error";
import { aplicarErroresApi } from "@/shared/lib/formularios";
import { listarDepartamentos, type Departamento } from "@/features/departamentos/services/departamentos.service";
import {
  clavesPersonas,
  crearPersona,
  listarPersonas,
  nombreCompleto,
  type Persona,
} from "@/features/personas/services/personas.service";
import { CamposPersona } from "@/features/personas/components/PersonaCampos";
import { datosPersona, esquemaPersona, type ValoresPersona } from "@/features/personas/validation/persona.schema";
import {
  clavesCuentas,
  crearCuenta,
  ROLES_PERSONALES,
  type CodigoActivacion as Creada,
  type CodigoRol,
} from "../services/cuentas.service";

type Tipo = "personal" | "departamento";
type ModoPersona = "existente" | "nueva";

const PERSONA_VACIA: ValoresPersona = { nombres: "", apellidos: "", tipo_documento: "", numero_documento: "", telefono: "", correo: "" };

export function NuevaCuentaDialog({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const qc = useQueryClient();
  const [tipo, setTipo] = useState<Tipo>("personal");
  const [modoPersona, setModoPersona] = useState<ModoPersona>("existente");
  const [usuario, setUsuario] = useState("");
  const [persona, setPersona] = useState<Persona | null>(null);
  // Persona registrada desde este formulario. Se conserva para reintentar la cuenta sin registrarla otra vez.
  const [personaRegistrada, setPersonaRegistrada] = useState<Persona | null>(null);
  const [departamento, setDepartamento] = useState<Departamento | null>(null);
  const [roles, setRoles] = useState<CodigoRol[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [creada, setCreada] = useState<Creada | null>(null);
  const formPersona = useForm<ValoresPersona>({ resolver: zodResolver(esquemaPersona), defaultValues: PERSONA_VACIA });

  const reiniciar = () => {
    setTipo("personal");
    setModoPersona("existente");
    setUsuario("");
    setPersona(null);
    setPersonaRegistrada(null);
    formPersona.reset(PERSONA_VACIA);
    setDepartamento(null);
    setRoles([]);
    setErrores({});
    setError(null);
    setCreada(null);
  };

  const cerrar = () => {
    reiniciar();
    onCerrar();
  };

  const elegirModo = (m: ModoPersona) => {
    setModoPersona(m);
    setPersona(null);
  };

  const registrarPersona = useMutation({
    mutationFn: crearPersona,
    onSuccess: () => qc.invalidateQueries({ queryKey: clavesPersonas.todas }),
  });

  const mutacion = useMutation({
    mutationFn: crearCuenta,
    onSuccess: (r) => {
      setCreada(r);
      qc.invalidateQueries({ queryKey: clavesCuentas.todas });
    },
    onError: (e) => {
      setErrores(getApiErrorDetails(e));
      setError(getApiErrorMessage(e, "No se pudo crear la cuenta."));
    },
  });

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const locales: Record<string, string> = {};
    if (!usuario.trim()) locales.nombre_usuario = "Requerido";
    if (tipo === "personal" && modoPersona === "existente" && !persona) locales.persona_id = "Elija una persona";
    if (tipo === "personal" && roles.length === 0) locales.roles = "Elija al menos un rol";
    if (tipo === "departamento" && !departamento) locales.departamento_id = "Elija un departamento";
    setErrores(locales);
    setError(null);
    if (Object.keys(locales).length) return;

    if (tipo === "departamento") {
      mutacion.mutate({ nombre_usuario: usuario.trim(), departamento_id: departamento!.id, roles: [] });
      return;
    }

    let personaId = persona?.id;
    if (modoPersona === "nueva") {
      if (!(await formPersona.trigger())) return;
      try {
        const registrada = await registrarPersona.mutateAsync(datosPersona(formPersona.getValues()));
        setPersonaRegistrada(registrada);
        setPersona(registrada);
        setModoPersona("existente");
        personaId = registrada.id;
      } catch (err) {
        setError(aplicarErroresApi(err, formPersona.setError, undefined, "No se pudo registrar la persona."));
        return;
      }
    }
    mutacion.mutate({ nombre_usuario: usuario.trim(), persona_id: personaId!, roles });
  };

  const ocupado = registrarPersona.isPending || mutacion.isPending;

  if (creada) {
    return (
      <Modal abierto={abierto} onCerrar={cerrar} titulo="Cuenta creada" pie={<Button onClick={cerrar}>Listo</Button>}>
        <CodigoActivacion codigo={creada.codigo_activacion} expira={creada.codigo_expira_en} usuario={creada.cuenta.nombre_usuario} />
      </Modal>
    );
  }

  return (
    <Modal
      abierto={abierto}
      onCerrar={cerrar}
      titulo="Nueva cuenta"
      descripcion="La persona fija su contraseña con el código de activación que se mostrará al crearla."
      onSubmit={enviar}
      pie={
        <>
          <Button type="button" variant="outline" onClick={cerrar} disabled={ocupado}>
            Cancelar
          </Button>
          <Button type="submit" loading={ocupado}>
            Crear cuenta
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {(["personal", "departamento"] as Tipo[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTipo(t)}
            className={`rounded-xl border p-3 text-left text-sm ${tipo === t ? "border-brand-500 bg-brand-50" : "border-gray-200"}`}
          >
            <span className="font-semibold text-gray-900">{t === "personal" ? "Personal" : "De departamento"}</span>
            <span className="block text-[12px] text-gray-500">
              {t === "personal" ? "Administración, junta o personal" : "Compartida por los ocupantes (portal)"}
            </span>
          </button>
        ))}
      </div>

      <Campo id="nombre_usuario" label="Nombre de usuario" error={errores.nombre_usuario} ayuda="3 a 50 caracteres: minúsculas, números, punto, guion.">
        <Input id="nombre_usuario" value={usuario} onChange={(e) => setUsuario(e.target.value)} aria-invalid={!!errores.nombre_usuario} />
      </Campo>

      {tipo === "personal" ? (
        <>
          <Campo label="Persona" error={errores.persona_id}>
            <div className="grid grid-cols-2 gap-2">
              {(["existente", "nueva"] as ModoPersona[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => elegirModo(m)}
                  disabled={m === "nueva" && personaRegistrada !== null}
                  className={`rounded-lg border px-3 py-2 text-left text-sm disabled:opacity-50 ${modoPersona === m ? "border-brand-500 bg-brand-50" : "border-gray-200"}`}
                >
                  {m === "existente" ? "Buscar existente" : "Registrar nueva"}
                </button>
              ))}
            </div>
            {modoPersona === "existente" ? (
              <Buscador
                clave={["personas"]}
                buscar={async (q) => (await listarPersonas({ q, limit: 20 })).items}
                idDe={(p) => p.id}
                etiqueta={nombreCompleto}
                detalle={(p) => p.numero_documento}
                seleccionado={persona}
                onSeleccionar={setPersona}
                placeholder="Buscar por nombre o documento"
                invalido={!!errores.persona_id}
              />
            ) : (
              <CamposPersona form={formPersona} />
            )}
          </Campo>
          <Campo label="Roles" error={errores.roles}>
            <div className="space-y-2">
              {ROLES_PERSONALES.map((r) => (
                <label key={r.codigo} className="flex items-center gap-2 text-sm text-gray-700">
                  <Checkbox
                    checked={roles.includes(r.codigo)}
                    onCheckedChange={(v) => setRoles((prev) => (v ? [...prev, r.codigo] : prev.filter((x) => x !== r.codigo)))}
                  />
                  {r.label}
                </label>
              ))}
            </div>
          </Campo>
        </>
      ) : (
        <Campo label="Departamento" error={errores.departamento_id}>
          <Buscador
            clave={["departamentos"]}
            buscar={async (q) => (await listarDepartamentos({ q, activo: true, limit: 20 })).items}
            idDe={(d) => d.id}
            etiqueta={(d) => d.codigo}
            detalle={(d) => (d.piso !== null ? `Piso ${d.piso}` : null)}
            seleccionado={departamento}
            onSeleccionar={setDepartamento}
            placeholder="Buscar por código"
            invalido={!!errores.departamento_id}
          />
        </Campo>
      )}
      <ErrorFormulario mensaje={error} />
    </Modal>
  );
}
