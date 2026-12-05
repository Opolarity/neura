import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface PrintTemplatesHeaderProps {
  onCreate: () => void;
  /** Dentro de Negocio > Documentos: subtítulo de sección, no título de página. */
  embedded?: boolean;
}

const PrintTemplatesHeader = ({ onCreate, embedded = false }: PrintTemplatesHeaderProps) => {
  return (
    <div className="flex justify-between items-center">
      {embedded ? (
        <h2 className="text-lg font-semibold text-foreground">Plantillas de impresión</h2>
      ) : (
        <h1 className="text-2xl font-bold text-foreground">
          Plantillas de impresión
        </h1>
      )}
      <Button onClick={onCreate} className="gap-2">
        <Plus className="w-4 h-4" />
        Nueva plantilla
      </Button>
    </div>
  );
};

export default PrintTemplatesHeader;
