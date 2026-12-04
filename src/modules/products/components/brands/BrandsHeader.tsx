import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { ComponentPermission } from "@/shared/components/component-permission";

interface BrandsHeaderProps {
  onOpen: () => void;
  /** Lo que va a la izquierda de los botones (las pestañas de Clasificaciones). */
  leading?: ReactNode;
}

export default function BrandsHeader({ onOpen, leading }: BrandsHeaderProps) {
  return (
    <div className="flex flex-wrap justify-between items-center gap-4">
      <div>{leading}</div>

      <ComponentPermission codeIn={["product_brands.create"]}>
        <Button onClick={onOpen}>
          <Plus className="w-4 h-4" />
          Nueva Marca
        </Button>
      </ComponentPermission>
    </div>
  );
}
