import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "@/shared/hooks/use-toast";

import { useAuth } from "@/modules/auth";

type ProtectedRouteProps = {
  code: string;
  /** Codes alternativos: basta con tener `code` o UNO de estos (p. ej. Clasificaciones). */
  codeIn?: readonly string[];
  children: React.ReactNode;
};

export function ProtectedRoute({
  code,
  codeIn,
  children,
}: ProtectedRouteProps) {
  const { permissionCodes, permissionsLoading } = useAuth();

  const hasPermission = [code, ...(codeIn ?? [])].some((c) => permissionCodes.includes(c));

  useEffect(() => {
    if (!permissionsLoading && !hasPermission) {
      toast({ title: "No tienes acceso", variant: "destructive" });
    }
  }, [permissionsLoading, hasPermission]);

  // Los códigos llegan por RPC: sin esto redirigiría antes de tenerlos.
  if (permissionsLoading) {
    return null;
  }

  if (!hasPermission) {
    return <Navigate to="/" replace />;
  }

  return children;
}
