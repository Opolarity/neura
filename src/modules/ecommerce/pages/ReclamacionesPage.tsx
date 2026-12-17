import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableSkeletonRows } from "@/shared/components/table-loading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { DeselectConfirmDialog, SelectionCheckbox } from "@/shared/components/selection-guard";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar";
import { Eye } from "lucide-react";
import { useReclamaciones } from "../hooks/useReclamaciones";
import { formatDateDisplay, formatDateTime } from "@/shared/utils/date";
import { ComponentPermission } from "@/shared/components/component-permission";
import ReclamacionesHeader from "../components/reclamaciones/ReclamacionesHeader";
import ReclamacionesFilterBar from "../components/reclamaciones/ReclamacionesFilterBar";
import ReclamacionesFilterModal from "../components/reclamaciones/ReclamacionesFilterModal";
import {
  ComplaintStatusBadge,
  ComplaintTypeBadge,
} from "../components/reclamaciones/ComplaintBadges";
import { COMPLAINTS_EXPORT_CODES } from "../utils/complaintsExport";

// Casilla, # Reclamo, Orden, Correo, Fecha de registro, Fecha de incidente,
// Monto, Tipo, Estado, Acción. Si el rol no puede exportar o ver el detalle, la
// casilla o la Acción no se pintan y este número queda largo: solo afecta a la fila de "no se encontraron reclamaciones", y la columna sobrante colapsa a 0px porque
// ninguna otra fila la ocupa.
const COL_SPAN = 10;

// Code de la columna Acción, en una constante para que la cabecera y la celda no
// puedan quedar con listas distintas y aparezca un th sin td o al revés.
const ACTION_CODES = ["ecommerce_claims.view"];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(amount);

export default function ReclamacionesPage() {
  const navigate = useNavigate();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const {
    reclamaciones,
    loading,
    exporting,
    search,
    status,
    pagination,
    onSearchChange,
    onStatusChange,
    onPageChange,
    onPageSizeChange,
    onExport,
    selection,
  } = useReclamaciones();

  return (
    <div className="h-full min-h-0 flex flex-col gap-4">
      <ReclamacionesHeader />

      <Card className="flex flex-col min-h-0 overflow-hidden">
        <CardHeader className="!p-4">
          <ReclamacionesFilterBar
            search={search}
            onSearchChange={(value) =>
              value === search ? onSearchChange(value) : selection.guard(() => onSearchChange(value))
            }
            onOpenFilters={() => setFiltersOpen(true)}
            hasActiveFilters={status !== ""}
            selection={selection}
            onExport={onExport}
            exporting={exporting}
            exportDisabled={pagination.total === 0}
          />
        </CardHeader>

        <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
          <TableLoadingArea loading={loading} rowCount={reclamaciones.length} className="h-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <ComponentPermission codeIn={COMPLAINTS_EXPORT_CODES}>
                    <TableHead className="w-12">
                      <SelectionCheckbox selection={selection} label="Seleccionar las reclamaciones de esta página" />
                    </TableHead>
                  </ComponentPermission>
                  <TableHead>N° reclamo</TableHead>
                  <TableHead># Orden</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead>Fecha de registro</TableHead>
                  <TableHead>Fecha de incidente</TableHead>
                  <TableHead>Monto</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Estado</TableHead>
                  {/* Se envuelve el th entero y no su texto: una celda vacía
                      sigue ocupando su ancho y deja un hueco muerto. */}
                  <ComponentPermission codeIn={ACTION_CODES}>
                    <TableHead>Acción</TableHead>
                  </ComponentPermission>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && reclamaciones.length === 0 ? (
                  <TableSkeletonRows rows={pagination.p_size}>
                    <ComponentPermission codeIn={COMPLAINTS_EXPORT_CODES}>
                      <SkeletonCell variant="checkbox" />
                    </ComponentPermission>
                    <SkeletonCell className="w-10" />
                    <SkeletonCell className="w-10" />
                    <SkeletonCell className="w-40" />
                    <SkeletonCell />
                    <SkeletonCell />
                    <SkeletonCell className="w-16" />
                    <SkeletonCell variant="badge" />
                    <SkeletonCell variant="badge" />
                    <ComponentPermission codeIn={ACTION_CODES}>
                      <SkeletonCell variant="actions" count={1} />
                    </ComponentPermission>
                  </TableSkeletonRows>
                ) : reclamaciones.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={COL_SPAN} className="text-center text-muted-foreground py-8">
                      No se encontraron reclamaciones
                    </TableCell>
                  </TableRow>
                ) : (
                  reclamaciones.map((r) => (
                    <TableRow key={r.id}>
                      <ComponentPermission codeIn={COMPLAINTS_EXPORT_CODES}>
                        <TableCell>
                          <SelectionCheckbox
                            selection={selection}
                            rowKeys={[r.id]}
                            label={`Seleccionar la reclamación ${r.id}`}
                          />
                        </TableCell>
                      </ComponentPermission>
                      <TableCell className="font-medium">#{r.id}</TableCell>
                      <TableCell>{r.orderId ? `#${r.orderId}` : "-"}</TableCell>
                      <TableCell>{r.email || "-"}</TableCell>
                      <TableCell>{r.createdAt ? formatDateTime(r.createdAt) : "-"}</TableCell>
                      <TableCell>
                        {r.incidentDate ? formatDateDisplay(r.incidentDate) : "-"}
                      </TableCell>
                      <TableCell>{formatCurrency(r.amountClaim)}</TableCell>
                      <TableCell>
                        <ComplaintTypeBadge claimType={r.claimType} />
                      </TableCell>
                      <TableCell>
                        <ComplaintStatusBadge status={r.status} />
                      </TableCell>
                      <ComponentPermission codeIn={ACTION_CODES}>
                        <TableCell>
                          {/* El botón lleva a /ecommerce/reclamaciones/view/:id, ya
                              protegida con ecommerce_claims.view: se reutiliza ese
                              code. */}
                          <Button
                            variant="outline"
                            size="sm"
                            title="Ver la reclamación"
                            onClick={() => navigate(`/ecommerce/reclamaciones/view/${r.id}`)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </ComponentPermission>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableLoadingArea>
        </CardContent>

        <CardFooter className="!p-0">
          <PaginationBar
            pagination={pagination}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
          />
        </CardFooter>
      </Card>

      <ReclamacionesFilterModal
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        status={status}
        onApply={(next) =>
          next === status ? onStatusChange(next) : selection.guard(() => onStatusChange(next))
        }
      />

      <DeselectConfirmDialog {...selection.dialogProps} />
    </div>
  );
}
