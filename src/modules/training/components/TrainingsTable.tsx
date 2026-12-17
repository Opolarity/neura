import { Eye, Plus } from "lucide-react";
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
import type { TrainingBooking, TrainingScope } from "../types/Training.types";
import { formatTrainingDateTime } from "../utils/formatTraining";
import { TrainingStatusBadge } from "./TrainingStatusBadge";

interface TrainingsTableProps {
  bookings: TrainingBooking[];
  loading: boolean;
  /** Tamaño de página elegido: cuántas filas de skeleton pintar. */
  pageSize: number;
  scope: TrainingScope;
  onSchedule: () => void;
  onViewDetail: (booking: TrainingBooking) => void;
}

const EMPTY_COPY: Record<TrainingScope, string> = {
  upcoming: "No tienes capacitaciones agendadas.",
  past: "Todavía no has tenido capacitaciones.",
  cancelled: "No hay capacitaciones canceladas.",
};

export const TrainingsTable = ({
  bookings,
  loading,
  pageSize,
  scope,
  onSchedule,
  onViewDetail,
}: TrainingsTableProps) => {
  return (
    <TableLoadingArea loading={loading} rowCount={bookings.length} className="h-full">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Capacitación</TableHead>
            <TableHead>Capacitador</TableHead>
            <TableHead>Fecha y hora</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="w-[80px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableStatusRow
            loading={loading}
            rowCount={bookings.length}
            colSpan={5}
            skeletonRows={pageSize}
            skeleton={
              <>
                <SkeletonCell />
                <SkeletonCell lines={2} />
                <SkeletonCell />
                <SkeletonCell variant="badge" />
                <SkeletonCell variant="actions" count={1} />
              </>
            }
            empty={
              <div className="flex flex-col items-center gap-3">
                <p>{EMPTY_COPY[scope]}</p>
                {scope === "upcoming" && (
                  <Button onClick={onSchedule}>
                    <Plus className="w-4 h-4 mr-2" />
                    Agendar la primera
                  </Button>
                )}
              </div>
            }
          />
          {bookings.map((booking) => (
            <TableRow key={booking.id}>
              <TableCell className="font-medium">{booking.title}</TableCell>
              <TableCell>
                <div className="flex flex-col">
                  <span>{booking.hostName}</span>
                  {booking.hostJobTitle && (
                    <span className="text-xs text-muted-foreground">
                      {booking.hostJobTitle}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell>{formatTrainingDateTime(booking.startsAt)}</TableCell>
              <TableCell>
                <TrainingStatusBadge booking={booking} />
              </TableCell>
              <TableCell>
                <Button
                  variant="outline"
                  size="sm"
                  title="Ver detalle de la capacitación"
                  aria-label="Ver detalle"
                  onClick={() => onViewDetail(booking)}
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
