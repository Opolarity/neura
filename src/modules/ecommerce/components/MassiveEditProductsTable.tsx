import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { SkeletonCell, TableSkeletonRows } from "@/shared/components/table-loading";
import { Checkbox } from "@/components/ui/checkbox";
import { ComponentPermission } from "@/shared/components/component-permission";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { VoucherPreviewModal } from "@/modules/sales/components/sales/VoucherPreviewModal";
import placeholderImage from "@/assets/product-placeholder.png";
import { Product } from "@/modules/products/types/Products.types";

// Tabla propia de Ecommerce > Edición masiva. Antes reusaba la de Productos
// apagando columnas con hideStock/hideStatus/hideActions, pero las dos tablas
// no comparten comportamiento: allá la selección alimenta el borrado masivo y
// se oculta con products.delete; aquí es el mecanismo de la edición en lote
// (textos, imágenes, tags, canales) y tiene que estar siempre disponible para
// quien entra a la pantalla, que ya está protegida por ecommerce_bulk_edit.view.
//
// Lo que sí se comparte es la capa de datos: el hook useProducts y los tipos
// del módulo de productos.

interface MassiveEditProductsTableProps {
  products: Product[];
  loading: boolean;
  /** Tamaño de página elegido: cuántas filas de skeleton pintar. */
  pageSize: number;
  search: string;
  selectedProducts: number[];
  onToggleProductSelection: (productId: number) => void;
  onToggleAllProductsSelection: () => void;
}

// Checkbox, ID, Imagen, Producto, Categoría, Precio, Imagen promocional. Si el
// rol no puede editar productos, la columna de selección no se pinta y este
// número queda uno largo: solo afecta a la fila de "no hay
// productos", y la columna sobrante colapsa a 0px porque ninguna otra fila la
// ocupa.
const COL_SPAN = 7;

// La selección solo alimenta el menú de edición masiva, que escribe propiedades
// del producto: sin products.edit no hay nada que hacer con lo seleccionado.
const SELECTION_CODES = ["products.edit"];

const MassiveEditProductsTable = ({
  products,
  loading,
  pageSize,
  search,
  selectedProducts,
  onToggleAllProductsSelection,
  onToggleProductSelection,
}: MassiveEditProductsTableProps) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  return (
    <div className="relative h-full">
      {loading && products.length > 0 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            {/* Se envuelve la celda entera y no solo el Checkbox: un th/td
                vacío sigue ocupando su ancho y deja un hueco muerto. */}
            <ComponentPermission codeIn={SELECTION_CODES}>
              <TableHead className="w-12">
                <Checkbox
                  // La selección acumula productos de otras páginas: la
                  // cabecera solo mira las filas visibles.
                  checked={
                    products.length > 0 &&
                    products.every((p) => selectedProducts.includes(p.id))
                  }
                  onCheckedChange={() => onToggleAllProductsSelection()}
                />
              </TableHead>
            </ComponentPermission>
            <TableHead className="w-16">ID</TableHead>
            <TableHead className="w-20">Imagen</TableHead>
            <TableHead>Producto</TableHead>
            <TableHead>Categoría</TableHead>
            <TableHead>Precio</TableHead>
            <TableHead>Imagen promocional</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && products.length === 0 ? (
            <TableSkeletonRows rows={pageSize}>
              <ComponentPermission codeIn={SELECTION_CODES}>
                <SkeletonCell variant="checkbox" />
              </ComponentPermission>
              <SkeletonCell className="w-10" />
              <SkeletonCell variant="image" />
              <SkeletonCell className="w-40" />
              <SkeletonCell />
              <SkeletonCell className="w-16" />
              <SkeletonCell />
            </TableSkeletonRows>
          ) : products.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={COL_SPAN}
                className="text-center py-8 text-muted-foreground"
              >
                {search
                  ? "No se encontraron productos"
                  : "No hay productos registrados"}
              </TableCell>
            </TableRow>
          ) : (
            products.map((product) => (
              <TableRow key={product.id}>
                <ComponentPermission codeIn={SELECTION_CODES}>
                  <TableCell>
                    <Checkbox
                      checked={selectedProducts.includes(product.id)}
                      onCheckedChange={() => onToggleProductSelection(product.id)}
                    />
                  </TableCell>
                </ComponentPermission>
                <TableCell className="font-mono text-muted-foreground">
                  {product.id}
                </TableCell>
                <TableCell>
                  <img
                    src={product.image || placeholderImage}
                    alt={product.name}
                    className="w-12 h-12 object-cover rounded"
                  />
                </TableCell>
                <TableCell className="font-medium">{product.name}</TableCell>
                <TableCell>{product.categories}</TableCell>
                <TableCell>S/ {product.price}</TableCell>
                <TableCell>
                  {product.promotionalImage ? (
                    <button
                      type="button"
                      onClick={() => setPreviewUrl(product.promotionalImage)}
                      title="Ver imagen promocional"
                      className="text-sm font-medium hover:underline"
                    >
                      Con imagen
                    </button>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Sin imagen
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* Mismo visor que los comprobantes de pago; `completed` oculta
          "Confirmar pago", que aquí no aplica. */}
      <VoucherPreviewModal
        open={previewUrl !== null}
        onOpenChange={(open) => !open && setPreviewUrl(null)}
        voucherSrc={previewUrl ?? ""}
        voucherName="imagen-promocional"
        title="Imagen promocional"
        completed
      />
    </div>
  );
};

export default MassiveEditProductsTable;
