import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface ProcessesHeaderProps {
  /** Crear un bloque de operación (operación padre: Ensamble, Cuello…). */
  onCreateBlock: () => void;
  /** Crear una operación, que se asigna a un bloque. */
  onCreateOperation: () => void;
}

const ProcessesHeader = ({ onCreateBlock, onCreateOperation }: ProcessesHeaderProps) => {
  return (
    <div className="flex justify-between items-center">
      <h1 className="text-2xl font-bold text-foreground">Operaciones</h1>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onCreateBlock} className="gap-2">
          <Plus className="w-4 h-4" />
          Nuevo bloque
        </Button>
        <Button onClick={onCreateOperation} className="gap-2">
          <Plus className="w-4 h-4" />
          Nueva operación
        </Button>
      </div>
    </div>
  );
};

export default ProcessesHeader;
