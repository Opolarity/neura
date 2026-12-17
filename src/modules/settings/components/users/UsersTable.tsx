import { Edit, Trash } from "lucide-react";
import { formatDateDisplay } from "@/shared/utils/date";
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
import { Users } from "../../types/Users.types";
import { ComponentPermission } from "@/shared/components/component-permission";

// Usuario, Nombres, Documentos, Almacen, Sucursales, Roles, Fecha de Creación,
// Acciones. Si el rol no puede editar ni eliminar, la columna de Acciones no se
// pinta y este número queda uno largo: solo afecta a la fila de "no se encontraron usuarios", y la columna sobrante colapsa a 0px porque
// ninguna otra fila la ocupa.
const COL_SPAN = 8;

// Codes de la columna Acciones, en una constante para que la cabecera y la
// celda no puedan quedar con listas distintas y aparezca un th sin td o al
// revés.
const ACTION_CODES = ["users.edit", "users.delete"];

interface UsersTableProps {
  users: Users[];
  loading: boolean;
  /** Tamaño de página elegido: cuántas filas de skeleton pintar. */
  pageSize: number;
  onEdit: (user: Users) => void;
  onDeleteClick: (user: Users) => void;
}

const UsersTable = ({ users, loading, pageSize, onEdit, onDeleteClick }: UsersTableProps) => {
  return (
    <TableLoadingArea loading={loading} rowCount={users.length} className="h-full">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Usuario</TableHead>
            <TableHead>Nombres</TableHead>
            <TableHead>Documentos</TableHead>
            <TableHead>Almacen</TableHead>
            <TableHead>Sucursales</TableHead>
            <TableHead>Roles</TableHead>
            <TableHead>Fecha de creación</TableHead>
            {/* Se envuelve el th entero y no su texto: una celda vacía sigue
                ocupando su ancho y deja un hueco muerto. */}
            <ComponentPermission codeIn={ACTION_CODES}>
              <TableHead>Acciones</TableHead>
            </ComponentPermission>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && users.length === 0 ? (
            <TableSkeletonRows rows={pageSize}>
              <SkeletonCell />
              <SkeletonCell className="w-40" />
              <SkeletonCell />
              <SkeletonCell />
              <SkeletonCell />
              <SkeletonCell />
              <SkeletonCell />
              <ComponentPermission codeIn={ACTION_CODES}>
                <SkeletonCell variant="actions" count={2} />
              </ComponentPermission>
            </TableSkeletonRows>
          ) : users.length === 0 ? (
            <TableRow>
              <TableCell colSpan={COL_SPAN} className="text-center">
                No se encontraron usuarios
              </TableCell>
            </TableRow>
          ) : (
            users.map((u) => (
              <TableRow key={u.profiles_id}>
                <TableCell>{u.user_name}</TableCell>
                <TableCell>{u.name}</TableCell>
                <TableCell>{u.document_number}</TableCell>
                <TableCell>{u.warehouse}</TableCell>
                <TableCell>{u.branches || "Sin sucursal"}</TableCell>
                <TableCell>{u.role || "Sin roles"}</TableCell>
                <TableCell>
                  {/* created_at es un instante. Antes se le cortaba la hora con
                      split("T")[0] —que da el dia UTC— y se re-parseaba local:
                      dos conversiones y ninguna en Lima. formatDateDisplay lo
                      resuelve de una. */}
                  {u.created_at ? formatDateDisplay(u.created_at) : "-"}
                </TableCell>
                <ComponentPermission codeIn={ACTION_CODES}>
                  <TableCell>
                    <div className="flex gap-2">
                      {/* El botón lleva a /settings/users/edit/:uid, ya protegida
                          con users.edit: se reutiliza ese code. */}
                      <ComponentPermission codeIn={["users.edit"]}>
                        <Button variant="outline" size="sm" title="Editar el usuario" onClick={() => onEdit(u)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                      </ComponentPermission>
                      <ComponentPermission codeIn={["users.delete"]}>
                        <Button
                          variant="destructive"
                          size="sm"
                          title="Eliminar el usuario"
                          onClick={() => onDeleteClick(u)}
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

export default UsersTable;
