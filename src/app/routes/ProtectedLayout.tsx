import { Navigate, useLocation } from "react-router-dom";
import { PropsWithChildren } from "react";
import { useAuth } from "@/modules/auth";
import { loginUrlWithNext } from "@/modules/auth/utils/safeNext";
import { isTutorialPath } from "@/modules/support/utils/tutorialLink";
import SplashPage from "@/shared/components/splash/SplashPage";

export default function ProtectedLayout({ children }: PropsWithChildren) {
  const { user, loading, permissionsLoading, appUserLoading, companyShortNameLoading, signingOut } = useAuth();
  const { pathname } = useLocation();
  const isLoading = permissionsLoading || appUserLoading || companyShortNameLoading;

  // Va antes que nada y desmontando el árbol (no como overlay): durante el
  // cierre el usuario sigue existiendo, y así ProtectedRoute no vuelve a
  // evaluar permisos con la sesión a medio cerrar.
  if (signingOut) return <SplashPage message="Cerrando sesión..." />;

  // Mientras se resuelve la sesión no se sabe aún si hay que ir al login: se
  // muestra el splash en vez de un frame en blanco.
  if (loading) return <SplashPage message="Iniciando sesión..." />;

  if (!user) {
    // El link compartido de un tutorial vuelve a su video tras iniciar sesión.
    return <Navigate to={isTutorialPath(pathname) ? loginUrlWithNext(pathname) : "/login"} replace />;
  }

  // El contenido se monta y carga por debajo; el splash sólo tapa mientras
  // se resuelven los permisos la primera vez (este layout no se remonta al
  // navegar entre páginas internas, así que no vuelve a mostrarse después).
  return (
    <div className="relative min-h-screen">
      {children}
      {isLoading && <SplashPage message="Iniciando sesión..." />}
    </div>
  );
}
