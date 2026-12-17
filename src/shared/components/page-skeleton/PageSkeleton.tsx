import { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/shared/utils/utils";

// El mismo tono que el skeleton de las tablas: `bg-muted`, el del Skeleton base,
// casi no se distingue del blanco de una Card.
const TONE = "bg-muted-foreground/15";

/** Un bloque gris suelto: un texto, una imagen, un botón. */
export const SkeletonBlock = ({ className }: { className?: string }) => (
  <Skeleton className={cn(TONE, "h-4 w-24", className)} />
);

/** Un campo de formulario: la etiqueta y la caja del input (o lo que mida `inputClassName`). */
export const SkeletonField = ({
  className,
  inputClassName,
}: {
  className?: string;
  inputClassName?: string;
}) => (
  <div className={cn("space-y-2", className)}>
    <SkeletonBlock className="h-4 w-28" />
    <SkeletonBlock className={cn("h-10 w-full", inputClassName)} />
  </div>
);

/** Un renglón con interruptor o casilla y su etiqueta. */
export const SkeletonToggle = ({ variant = "switch" }: { variant?: "switch" | "checkbox" }) => (
  <div className="flex items-center gap-2">
    <SkeletonBlock className={variant === "switch" ? "h-6 w-11 rounded-full" : "h-4 w-4 rounded-sm"} />
    <SkeletonBlock className="h-4 w-32" />
  </div>
);

/**
 * Una Card con su título real y el contenido en gris. El título se pinta de
 * verdad: así se ve desde el primer momento qué pantalla es y dónde va cada cosa.
 */
export const SkeletonCard = ({
  title,
  className,
  children,
}: {
  title: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <Card className={className} aria-busy="true">
    <CardHeader>
      <CardTitle>{title}</CardTitle>
    </CardHeader>
    <CardContent className="space-y-4" aria-hidden="true">
      {children}
    </CardContent>
  </Card>
);
