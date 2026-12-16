import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "@/shared/hooks/use-toast";

import { useAuth } from "@/modules/auth";
import { PlanLockedPage } from "@/shared/components/plan-lock";
import { getLockedPlan } from "@/app/data/permissions";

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
  const codes = [code, ...(codeIn ?? [])];
  const { permissionCodes, permissionsLoading, isAdmin, lockedPermissions } = useAuth();

  const hasPermission = codes.some((c) => permissionCodes.includes(c));
  // Un admin que entra por URL a algo que su plan no incluye ve el aviso de
  // subir de plan, igual que en el sidebar, en vez de un "No tienes acceso".
  const lockedPlan = isAdmin ? getLockedPlan(codes, permissionCodes, lockedPermissions) : null;

  useEffect(() => {
    if (!permissionsLoading && !hasPermission && !lockedPlan) {
      toast({ title: "No tienes acceso", variant: "destructive" });
    }
  }, [permissionsLoading, hasPermission, lockedPlan]);

  // Los códigos llegan por RPC: sin esto redirigiría antes de tenerlos.
  if (permissionsLoading) {
    return null;
  }

  if (lockedPlan) {
    return <PlanLockedPage plan={lockedPlan} />;
  }

  if (!hasPermission) {
    return <Navigate to="/" replace />;
  }

  return children;
}
