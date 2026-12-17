/**
 * El editor de la tienda avisaba con `sonner` y su propio Toaster, distinto del
 * resto del ERP. Este puente mantiene la forma `toast.success(...)` /
 * `toast.error(...)` pero pinta el aviso estándar (`shared/hooks/use-toast`).
 */
import type { ReactNode } from "react";
import { toast as base } from "@/shared/hooks/use-toast";

const show =
  (variant: "success" | "destructive" | "warning" | "info") =>
  (title: string, opts?: { description?: ReactNode }) =>
    base({ title, description: opts?.description, variant });

export const toast = Object.assign(show("success"), {
  success: show("success"),
  error: show("destructive"),
  warning: show("warning"),
  info: show("info"),
});
