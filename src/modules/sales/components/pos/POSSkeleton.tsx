import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SkeletonBlock, SkeletonField } from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras carga el punto de venta: el primer paso, la
 * configuración de la venta, con su título real y los campos en gris, en vez de
 * un «Cargando…» que tape la página. La barra de arriba y los pasos los pinta
 * la página.
 */
export default function POSSkeleton() {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-foreground">Nueva venta</h1>
      </div>

      <Card className="mb-6" aria-busy="true">
        <CardHeader>
          <CardTitle className="text-lg">Configuracion de Venta</CardTitle>
          <CardDescription>
            Defina el almacen y la lista de precios para cargar el catalogo de productos correspondiente.
          </CardDescription>
        </CardHeader>
        <CardContent aria-hidden="true">
          <div className="grid grid-cols-2 gap-6">
            <SkeletonField />
            <SkeletonField />
          </div>

          <div className="flex items-center justify-between mt-8 pt-6 border-t">
            <SkeletonBlock className="h-10 w-32" />
            <SkeletonBlock className="h-10 w-40" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
