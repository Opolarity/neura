import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableSkeletonRows } from "@/shared/components/table-loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Edit, Trash } from "lucide-react";
import { BusinessAccount } from "../../types/BusinessAccount.types";
import { ComponentPermission } from "@/shared/components/component-permission";

// ID, Nombre, Banco, N° Cuenta, Sucursal, Monto Total, Estado, Acciones. Si el rol no
// puede editar ni eliminar, la columna de Acciones no se pinta y este número
// queda uno largo: solo afecta a la fila de "no se encontraron
// cuentas de negocio", y la columna sobrante colapsa a 0px porque ninguna otra
// fila la ocupa.
const COL_SPAN = 8;

// Codes de la columna Acciones, en una constante para que la cabecera y la
// celda no puedan quedar con listas distintas y aparezca un th sin td o al
// revés.
const ACTION_CODES = ["business_accounts.edit", "business_accounts.delete"];

interface BusinessAccountTableProps {
  loading: boolean;
  /** Tamaño de página elegido: cuántas filas de skeleton pintar. */
  pageSize: number;
  businessAccounts: BusinessAccount[];
  onEditItem: (item: BusinessAccount) => void;
  onOpenChange: (open: boolean) => void;
  onDeleteClick: (item: BusinessAccount) => void;
}

const BusinessAccountTable = ({
  loading,
  pageSize,
  businessAccounts,
  onEditItem,
  onOpenChange,
  onDeleteClick,
}: BusinessAccountTableProps) => {
  return (
    <TableLoadingArea loading={loading} rowCount={businessAccounts.length} className="h-full">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">ID</TableHead>
            <TableHead>Nombre</TableHead>
            <TableHead>Banco</TableHead>
            <TableHead>N° cuenta</TableHead>
            <TableHead>Sucursal</TableHead>
            <TableHead className="text-right">Monto total</TableHead>
            <TableHead className="text-center">Estado</TableHead>
            {/* Se envuelve el th entero y no su texto: una celda vacía sigue
                ocupando su ancho y deja un hueco muerto. */}
            <ComponentPermission codeIn={ACTION_CODES}>
              <TableHead className="text-center w-28">Acciones</TableHead>
            </ComponentPermission>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && businessAccounts.length === 0 ? (
            <TableSkeletonRows rows={pageSize}>
              <SkeletonCell className="w-10" />
              <SkeletonCell className="w-40" />
              <SkeletonCell />
              <SkeletonCell className="w-10" />
              <SkeletonCell />
              <SkeletonCell align="right" className="w-16" />
              <SkeletonCell variant="badge" align="center" />
              <ComponentPermission codeIn={ACTION_CODES}>
                <SkeletonCell variant="actions" count={2} align="center" />
              </ComponentPermission>
            </TableSkeletonRows>
          ) : businessAccounts.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={COL_SPAN}
                className="text-center py-10 text-muted-foreground"
              >
                No se encontraron cuentas de negocio
              </TableCell>
            </TableRow>
          ) : (
            businessAccounts.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-mono text-muted-foreground">
                  {item.id}
                </TableCell>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell>{item.bank}</TableCell>
                <TableCell className="font-mono text-sm">
                  {item.account_number}
                </TableCell>
                {/* Una caja sin sucursal queda invisible en el selector de
                    movimientos: aquí se muestra explícitamente para que no sea
                    un estado silencioso. */}
                <TableCell className={item.branch_name ? "" : "text-muted-foreground"}>
                  {item.branch_name ?? "Sin sucursal"}
                </TableCell>
                <TableCell className="text-right">
                  {item.total_amount != null
                    ? new Intl.NumberFormat("es-PE", {
                      style: "currency",
                      currency: "PEN",
                      minimumFractionDigits: 0,
                    }).format(item.total_amount)
                    : "—"}
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant={item.is_active ? "default" : "secondary"}>
                    {item.is_active ? "Activo" : "Inactivo"}
                  </Badge>
                </TableCell>
                <ComponentPermission codeIn={ACTION_CODES}>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <ComponentPermission codeIn={["business_accounts.edit"]}>
                        <Button
                          variant="outline"
                          size="sm"
                          title="Editar la cuenta"
                          onClick={() => {
                            onEditItem(item);
                            onOpenChange(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </ComponentPermission>
                      <ComponentPermission codeIn={["business_accounts.delete"]}>
                        <Button
                          variant="destructive"
                          size="sm"
                          title="Eliminar la cuenta"
                          onClick={() => onDeleteClick(item)}
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </ComponentPermission>
                    </div>
                  </TableCell>
                </ComponentPermission>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableLoadingArea>
  );
};

export default BusinessAccountTable;
