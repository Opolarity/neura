import { Plus, Unplug } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DevicesHeaderProps {
  onEnable: () => void;
  /** Equipos marcados en la tabla: con alguno aparece «Desactivar». */
  selectedCount: number;
  onBulkRevoke: () => void;
  saving: boolean;
}

const DevicesHeader = ({ onEnable, selectedCount, onBulkRevoke, saving }: DevicesHeaderProps) => (
  <div className="flex justify-between items-center">
    <h1 className="text-2xl font-bold text-foreground">Equipos de marcación</h1>
    <div className="flex items-center gap-2">
      {selectedCount > 0 && (
        <Button variant="outline" className="gap-2" disabled={saving} onClick={onBulkRevoke}>
          <Unplug className="w-4 h-4" />
          Desactivar {selectedCount} seleccionado{selectedCount === 1 ? "" : "s"}
        </Button>
      )}
      <Button onClick={onEnable} className="gap-2">
        <Plus className="w-4 h-4" />
        Habilitar equipo
      </Button>
    </div>
  </div>
);

export default DevicesHeader;
