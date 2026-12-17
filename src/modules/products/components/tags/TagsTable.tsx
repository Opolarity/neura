import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableSkeletonRows } from "@/shared/components/table-loading";
import { Edit, Trash } from "lucide-react";
import { ComponentPermission } from "@/shared/components/component-permission";
import type { Tag, EditTagPayload } from "@/modules/products/types/Tags.types";

// Codes de la columna Acciones. En una constante para que la cabecera y las
// celdas no puedan quedar con listas distintas y aparezca un th sin td.
const ACTION_CODES = ["product_tags.edit", "product_tags.delete"];

interface TagsTableProps {
  tags: Tag[];
  isLoading: boolean;
  /** Tamaño de página elegido: cuántas filas de skeleton pintar. */
  pageSize: number;
  error: boolean;
  onEdit: (payload: EditTagPayload) => void;
  onDelete: (tag: Tag) => void;
}

export default function TagsTable({ tags, isLoading, pageSize, error, onEdit, onDelete }: TagsTableProps) {
  const renderBody = () => {
    if (isLoading && tags.length === 0) {
      return (
        <TableSkeletonRows rows={pageSize}>
          <SkeletonCell className="w-10" />
          <SkeletonCell className="w-40" />
          <SkeletonCell />
          <SkeletonCell className="w-40" />
          <ComponentPermission codeIn={ACTION_CODES}>
            <SkeletonCell variant="actions" count={2} />
          </ComponentPermission>
        </TableSkeletonRows>
      );
    }

    if (error) {
      return (
        <TableRow>
          <TableCell colSpan={5} className="text-center py-8 text-destructive">
            No se pudieron cargar los datos.
          </TableCell>
        </TableRow>
      );
    }

    if (tags.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
            No hay etiquetas registradas.
          </TableCell>
        </TableRow>
      );
    }

    return tags.map((tag) => (
      <TableRow key={tag.id}>
        <TableCell className="font-mono text-muted-foreground">{tag.id}</TableCell>
        <TableCell>{tag.name}</TableCell>
        <TableCell>{tag.code}</TableCell>
        <TableCell>{tag.products_count}</TableCell>
        <ComponentPermission codeIn={ACTION_CODES}>
          <TableCell>
            <div className="flex gap-2">
              <ComponentPermission codeIn={["product_tags.edit"]}>
                <Button variant="outline" size="sm" onClick={() => onEdit({ id: tag.id, name: tag.name, code: tag.code })}>
                  <Edit className="w-4 h-4" />
                </Button>
              </ComponentPermission>
              <ComponentPermission codeIn={["product_tags.delete"]}>
                <Button variant="destructive" size="sm" onClick={() => onDelete(tag)}>
                  <Trash className="w-4 h-4" />
                </Button>
              </ComponentPermission>
            </div>
          </TableCell>
        </ComponentPermission>
      </TableRow>
    ));
  };

  return (
    <TableLoadingArea loading={isLoading} rowCount={tags.length} className="h-full">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">ID</TableHead>
            <TableHead>Nombre</TableHead>
            <TableHead>Código</TableHead>
            <TableHead>Productos</TableHead>
            {/* Se envuelve la celda entera, no su contenido: un th/td vacío
                sigue ocupando ancho. Basta con tener UNA de las dos acciones
                para que la columna tenga sentido. */}
            <ComponentPermission codeIn={ACTION_CODES}>
              <TableHead>Acciones</TableHead>
            </ComponentPermission>
          </TableRow>
        </TableHeader>
        <TableBody>{renderBody()}</TableBody>
      </Table>
    </TableLoadingArea>
  );
}
