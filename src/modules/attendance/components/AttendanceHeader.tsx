import { Plus, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AttendanceHeaderProps {
  /** Con attendance.manage: corregir, registrar o eliminar marcas a mano. */
  canManage: boolean;
  onCreate: () => void;
  /** Marcas seleccionadas en la tabla: con alguna aparece «Eliminar». */
  selectedCount: number;
  onBulkDelete: () => void;
  saving: boolean;
}

/** Header de Asistencia › Marcas: el título, eliminar en bloque y "Registrar marca" (exportar va en la barra de la tabla). */
const AttendanceHeader = ({ canManage, onCreate, selectedCount, onBulkDelete, saving }: AttendanceHeaderProps) => (
  <div className="flex justify-between items-center">
    <h1 className="text-2xl font-bold text-foreground">Marcas</h1>
    {canManage && (
      <div className="flex items-center gap-2">
        {selectedCount > 0 && (
          <Button variant="destructive" className="gap-2" disabled={saving} onClick={onBulkDelete}>
            <Trash className="w-4 h-4" />
            Eliminar {selectedCount} seleccionada{selectedCount === 1 ? "" : "s"}
          </Button>
        )}
        <Button onClick={onCreate} className="gap-2">
          <Plus className="w-4 h-4" />
          Registrar marca
        </Button>
      </div>
    )}
  </div>
);

export default AttendanceHeader;
