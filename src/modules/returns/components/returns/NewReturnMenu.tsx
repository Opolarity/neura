import { ArrowLeftRight, ChevronDown, Plus, RotateCcw, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ReturnTypeCode } from "../../utils/returnableOrder";

interface NewReturnMenuProps {
  onSelect: (code: ReturnTypeCode) => void;
}

/** Primero qué se va a registrar; el pedido se elige después. */
export const NewReturnMenu = ({ onSelect }: NewReturnMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button className="gap-2">
        <Plus className="h-4 w-4" />
        Nuevo cambio o devolución
        <ChevronDown className="h-4 w-4" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem onClick={() => onSelect("DVT")} className="gap-2">
        <RotateCcw className="h-4 w-4" />
        Devolución total
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => onSelect("DVP")} className="gap-2">
        <Undo2 className="h-4 w-4" />
        Devolución parcial
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => onSelect("CAM")} className="gap-2">
        <ArrowLeftRight className="h-4 w-4" />
        Cambio
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);
