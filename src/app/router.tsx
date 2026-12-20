import { createBrowserRouter } from "react-router-dom";
import { ProtectedLayout } from "./layouts/ProtectedLayout";
import AdminLayout from "./layouts/AdminLayout";
import AuthLayout from "./layouts/AuthLayout";
import SplashScreen from "@/shared/components/SplashScreen";
import Error404 from "@/features/error-pages/pages/Error404";

// Cada pantalla en su propio archivo: el inicio de sesión no descarga toda la
// administración, y cada sección se baja la primera vez que se abre.
const pagina = (cargar: () => Promise<{ default: React.ComponentType }>) => async () => ({
  Component: (await cargar()).default,
});

export const router = createBrowserRouter([
  {
    path: "/",
    element: <ProtectedLayout />,
    errorElement: <Error404 />,
    hydrateFallbackElement: <SplashScreen />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, lazy: pagina(() => import("@/features/inicio/pages/InicioPage")), handle: { titulo: "Inicio" } },
          { path: "estructura", lazy: pagina(() => import("@/features/estructura/pages/EstructuraPage")), handle: { titulo: "Estructura" } },
          { path: "departamentos", lazy: pagina(() => import("@/features/departamentos/pages/DepartamentosPage")), handle: { titulo: "Departamentos" } },
          { path: "departamentos/:id", lazy: pagina(() => import("@/features/departamentos/pages/DepartamentoPage")), handle: { titulo: "Departamento" } },
          { path: "personas", lazy: pagina(() => import("@/features/personas/pages/PersonasPage")), handle: { titulo: "Personas" } },
          { path: "personas/:id", lazy: pagina(() => import("@/features/personas/pages/PersonaPage")), handle: { titulo: "Persona" } },
          { path: "periodos", lazy: pagina(() => import("@/features/periodos/pages/PeriodosPage")), handle: { titulo: "Periodos y cuotas" } },
          { path: "periodos/:id", lazy: pagina(() => import("@/features/periodos/pages/PeriodoPage")), handle: { titulo: "Periodo" } },
          { path: "gastos", lazy: pagina(() => import("@/features/gastos/pages/GastosPage")), handle: { titulo: "Gastos" } },
          { path: "gastos/:id", lazy: pagina(() => import("@/features/gastos/pages/GastoPage")), handle: { titulo: "Gasto" } },
          { path: "proveedores", lazy: pagina(() => import("@/features/gastos/pages/ProveedoresPage")), handle: { titulo: "Proveedores" } },
          { path: "liquidaciones", lazy: pagina(() => import("@/features/liquidaciones/pages/LiquidacionesPage")), handle: { titulo: "Liquidaciones" } },
          { path: "liquidaciones/:id", lazy: pagina(() => import("@/features/liquidaciones/pages/LiquidacionPage")), handle: { titulo: "Liquidación" } },
          { path: "multas", lazy: pagina(() => import("@/features/multas/pages/MultasPage")), handle: { titulo: "Multas" } },
          { path: "reportes", lazy: pagina(() => import("@/features/reportes/pages/ReportesPage")), handle: { titulo: "Reportes" } },
          { path: "avisos", lazy: pagina(() => import("@/features/avisos/pages/AvisosPage")), handle: { titulo: "Avisos" } },
          { path: "solicitudes", lazy: pagina(() => import("@/features/solicitudes/pages/SolicitudesPage")), handle: { titulo: "Solicitudes" } },
          { path: "solicitudes/configuracion", lazy: pagina(() => import("@/features/solicitudes/pages/ConfiguracionSolicitudesPage")), handle: { titulo: "Límites de solicitudes" } },
          { path: "solicitudes/:id", lazy: pagina(() => import("@/features/solicitudes/pages/SolicitudPage")), handle: { titulo: "Solicitud" } },
          { path: "comunicados", lazy: pagina(() => import("@/features/comunicados/pages/ComunicadosPage")), handle: { titulo: "Comunicados" } },
          { path: "comunicados/suspensiones", lazy: pagina(() => import("@/features/comunicados/pages/SuspensionesPage")), handle: { titulo: "Suspensiones de comunicados" } },
          { path: "comunicados/configuracion", lazy: pagina(() => import("@/features/comunicados/pages/ConfiguracionComunicadosPage")), handle: { titulo: "Límites de comunicados" } },
          { path: "comunicados/:id", lazy: pagina(() => import("@/features/comunicados/pages/ComunicadoPage")), handle: { titulo: "Comunicado" } },
          { path: "areas-comunes", lazy: pagina(() => import("@/features/areas-comunes/pages/AreasPage")), handle: { titulo: "Áreas comunes" } },
          { path: "areas-comunes/:id", lazy: pagina(() => import("@/features/areas-comunes/pages/AreaPage")), handle: { titulo: "Área común" } },
          { path: "reservas", lazy: pagina(() => import("@/features/reservas/pages/ReservasPage")), handle: { titulo: "Reservas" } },
          { path: "reservas/configuracion", lazy: pagina(() => import("@/features/reservas/pages/ConfiguracionReservasPage")), handle: { titulo: "Límites de reserva" } },
          { path: "reservas/nueva", lazy: pagina(() => import("@/features/reservas/pages/NuevaReservaPage")), handle: { titulo: "Registrar reserva" } },
          { path: "reservas/:id", lazy: pagina(() => import("@/features/reservas/pages/ReservaPage")), handle: { titulo: "Reserva" } },
          { path: "visitas", lazy: pagina(() => import("@/features/visitas/pages/VisitasPage")), handle: { titulo: "Visitas" } },
          { path: "asambleas", lazy: pagina(() => import("@/features/asambleas/pages/AsambleasPage")), handle: { titulo: "Asambleas" } },
          { path: "contometros", lazy: pagina(() => import("@/features/contometros/pages/ContometrosPage")), handle: { titulo: "Contómetros" } },
          { path: "paqueteria", lazy: pagina(() => import("@/features/paqueteria/pages/PaqueteriaPage")), handle: { titulo: "Paquetería" } },
          { path: "porteria", lazy: pagina(() => import("@/features/visitas/pages/PorteriaPage")), handle: { titulo: "Portería" } },
          { path: "cuentas", lazy: pagina(() => import("@/features/cuentas/pages/CuentasPage")), handle: { titulo: "Cuentas de acceso" } },
          { path: "cuentas/:id", lazy: pagina(() => import("@/features/cuentas/pages/CuentaDetallePage")), handle: { titulo: "Cuenta" } },
          { path: "roles", lazy: pagina(() => import("@/features/cuentas/pages/RolesPage")), handle: { titulo: "Roles y permisos" } },
        ],
      },
    ],
  },
  {
    element: <AuthLayout />,
    hydrateFallbackElement: <SplashScreen />,
    children: [
      { path: "/login", lazy: pagina(() => import("@/features/auth/pages/SignInPage")) },
      { path: "/activar", lazy: pagina(() => import("@/features/auth/pages/ActivarPage")) },
    ],
  },
  { path: "/estado", lazy: pagina(() => import("@/features/inicio/pages/EstadoPage")), hydrateFallbackElement: <SplashScreen /> },
  { path: "*", element: <Error404 /> },
]);
