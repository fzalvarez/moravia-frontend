import { Building2Icon } from "lucide-react";

export function Marca() {
  return (
    <div className="flex items-center gap-2.5 mb-8">
      <div className="w-10 h-10 rounded-lg bg-brand-500 flex items-center justify-center text-white">
        <Building2Icon className="size-5" />
      </div>
      <div>
        <span className="block font-semibold text-lg leading-tight tracking-tight text-gray-900">
          moravia<sup className="ml-0.5 text-[10px] font-semibold text-brand-500">IA</sup>
        </span>
        <span className="text-[10px] uppercase tracking-wider font-semibold text-brand-500">
          Administración del condominio
        </span>
      </div>
    </div>
  );
}
