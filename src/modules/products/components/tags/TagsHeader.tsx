import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { ComponentPermission } from "@/shared/components/component-permission";

interface TagsHeaderProps {
  onOpen: () => void;
  /** Lo que va a la izquierda de los botones (las pestañas de Clasificaciones). */
  leading?: ReactNode;
}

export default function TagsHeader({ onOpen, leading }: TagsHeaderProps) {
  return (
    <div className="flex flex-wrap justify-between items-center gap-4">
      <div>{leading}</div>

      <ComponentPermission codeIn={["product_tags.create"]}>
        <Button onClick={onOpen}>
          <Plus className="w-4 h-4" />
          Nueva Etiqueta
        </Button>
      </ComponentPermission>
    </div>
  );
}
