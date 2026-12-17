import { SkeletonField } from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llega el cliente: los seis campos del formulario en
 * gris (nombres, apellidos y documento), en vez de un «Cargando…» que tape la
 * página. La cabecera y los botones los pinta la página.
 */
export default function EditClientSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4" aria-busy="true">
      {Array.from({ length: 6 }, (_, i) => (
        <SkeletonField key={i} />
      ))}
    </div>
  );
}
