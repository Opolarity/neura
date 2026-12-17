import { Eye, Paperclip, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableStatusRow } from "@/shared/components/table-loading";
import { formatDateDisplay, formatDateTime } from "@/shared/utils/date";
import type { SupportRequestListItem } from "../../types/Support.types";
import { formatSupportCodes } from "../../utils/requestCodes";
import { SupportStatusBadge } from "./SupportStatusBadge";
import { SupportTeamRepliesIndicator } from "./SupportTeamRepliesIndicator";

interface SupportRequestsTableProps {
  requests: SupportRequestListItem[];
  loading: boolean;
  /** Tamaño de página elegido: cuántas filas de skeleton pintar. */
  pageSize: number;
  /** Hay algún filtro activo (cambia el copy del estado vacío). */
  hasActiveFilters: boolean;
  onNewRequest: () => void;
  onClearFilters: () => void;
  onViewDetail: (id: string) => void;
}

export const SupportRequestsTable = ({
  requests,
  loading,
  pageSize,
  hasActiveFilters,
  onNewRequest,
  onClearFilters,
  onViewDetail,
}: SupportRequestsTableProps) => {
  return (
    <TableLoadingArea loading={loading} rowCount={requests.length} className="h-full">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Solicitud</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Reportado por</TableHead>
            <TableHead>Origen</TableHead>
            <TableHead className="text-center">Adjuntos</TableHead>
            <TableHead>Fecha límite</TableHead>
            <TableHead>Creada</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableStatusRow
            loading={loading}
            rowCount={requests.length}
            colSpan={9}
            skeletonRows={pageSize}
            skeleton={
              <>
                <SkeletonCell lines={2} />
                <SkeletonCell variant="badge" />
                <SkeletonCell variant="badge" />
                <SkeletonCell />
                <SkeletonCell />
                <SkeletonCell align="center" />
                <SkeletonCell />
                <SkeletonCell />
                <SkeletonCell variant="actions" count={1} align="right" />
              </>
            }
            empty={
              <div className="flex flex-col items-center gap-3">
                {hasActiveFilters ? (
                  <>
                    <p>No hay solicitudes que cumplan los filtros.</p>
                    <Button variant="outline" onClick={onClearFilters}>
                      Ver todas
                    </Button>
                  </>
                ) : (
                  <>
                    <p>Todavía no hay solicitudes registradas para tu empresa.</p>
                    <Button onClick={onNewRequest}>
                      <Plus className="w-4 h-4 mr-2" />
                      Crear la primera solicitud
                    </Button>
                  </>
                )}
              </div>
            }
          />
          {requests.map((request) => (
            <TableRow key={request.id}>
              <TableCell>
                <div className="flex items-start gap-2">
                  {/* T-993: respuesta de soporte sin leer. Punto + negrita, sin
                      color nuevo: se va al abrir la solicitud. */}
                  <span
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${request.hasUnread ? "bg-destructive" : "bg-transparent"}`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className={request.hasUnread ? "font-semibold" : "font-medium"}>
                      {request.title}
                      {request.hasUnread && <span className="sr-only"> (respuesta sin leer)</span>}
                    </p>
                    {/* Los códigos por los que se busca la solicitud. Antes aquí
                        solo salía el de la tarea y en crudo ("219"): sin el
                        prefijo y sin el S-n, el usuario no tenía de dónde copiar
                        lo que va a pegar en el buscador. */}
                    {formatSupportCodes(request) !== "" && (
                      <p className="text-xs text-muted-foreground">
                        {formatSupportCodes(request)}
                      </p>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={request.requestType === "ticket" ? "default" : "secondary"}>
                  {request.requestType === "ticket" ? "Problema" : "Sugerencia"}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <SupportStatusBadge item={request} />
                  <SupportTeamRepliesIndicator count={request.teamRepliesNew} />
                </div>
              </TableCell>
              <TableCell>
                {request.reporterName || <span className="text-muted-foreground">-</span>}
              </TableCell>
              <TableCell>
                {request.originHost ? (
                  <span className="text-sm">{request.originLabel}</span>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell className="text-center">
                {request.attachmentsCount > 0 ? (
                  <span className="inline-flex items-center gap-1 text-sm">
                    <Paperclip className="w-3.5 h-3.5 text-muted-foreground" />
                    {request.attachmentsCount}
                  </span>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell>
                {/* Estimación de OPOLARITY, no un compromiso. El guion cubre por
                    igual "todavía no es tarea" y "aún sin planificar": no se
                    rotula como "sin fecha límite" para no prometer lo contrario. */}
                {request.dueDate ? (
                  <span className="text-sm">{formatDateDisplay(request.dueDate)}</span>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell>
                <span className="text-sm">{formatDateTime(request.createdAt)}</span>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="outline"
                  size="sm"
                  title="Ver detalle de la solicitud"
                  aria-label={`Ver detalle de ${request.title}`}
                  onClick={() => onViewDetail(request.id)}
                >
                  <Eye className="w-4 h-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableLoadingArea>
  );
};
