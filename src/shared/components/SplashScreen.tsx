import { LoaderIcon } from "lucide-react";

export default function SplashScreen() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-surface">
      <div className="flex items-center gap-2 text-2xl font-semibold text-brand-500">
        <LoaderIcon className="animate-spin size-7" />
        <span>moravia</span>
      </div>
      <p className="text-gray-500 text-sm">Cargando...</p>
    </div>
  );
}
