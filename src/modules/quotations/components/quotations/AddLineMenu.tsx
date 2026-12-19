import { ChevronDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ServiceTab } from "../../types/Quotations.types";

interface AddLineMenuProps {
  onAdd: (kind: ServiceTab) => void;
  disabled?: boolean;
}

/** Qué se agrega a la cotización: un trabajo del proveedor o un material. */
export const AddLineMenu = ({ onAdd, disabled }: AddLineMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button size="sm" className="gap-2" disabled={disabled}>
        <Plus className="h-4 w-4" />
        Agregar
        <ChevronDown className="h-4 w-4" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem onClick={() => onAdd("SERVICE")}>Servicio</DropdownMenuItem>
      <DropdownMenuItem onClick={() => onAdd("MATERIAL")}>Material</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);
