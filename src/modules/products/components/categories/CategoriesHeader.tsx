import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { ComponentPermission } from "@/shared/components/component-permission";

interface CategoriesHeaderProps {
    onOpen: () => void;
    /** Lo que va a la izquierda de los botones (las pestañas de Clasificaciones). */
    leading?: ReactNode;
}

const CategoriesHeader = ({ onOpen, leading }: CategoriesHeaderProps) => {
    return (
        <div className="flex flex-wrap justify-between items-center gap-4">
            <div>{leading}</div>
            <div className="flex gap-2">
                <ComponentPermission codeIn={["product_categories.create"]}>
                    <Button onClick={() => onOpen()}>
                        <Plus className="mr-2 h-4 w-4" />
                        Añadir categoría
                    </Button>
                </ComponentPermission>
            </div>
        </div>
    )
}

export default CategoriesHeader
