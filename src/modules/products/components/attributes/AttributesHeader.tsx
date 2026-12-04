import { Button } from "@/components/ui/button";
import { Plus, List } from "lucide-react";
import type { ReactNode } from "react";
import { ComponentPermission } from "@/shared/components/component-permission";

interface AttributesHeaderProps {
  onNewAttribute: () => void;
  onNewTerm: () => void;
  /** Lo que va a la izquierda de los botones (las pestañas de Clasificaciones). */
  leading?: ReactNode;
}

const AttributesHeader = ({
  onNewAttribute,
  onNewTerm,
  leading,
}: AttributesHeaderProps) => {
  return (
    <div className="flex flex-wrap justify-between items-center gap-4">
      <div>{leading}</div>
      {/* Los dos botones van con codes distintos: la pantalla es una, pero
          crear un atributo y crear un término se conceden por separado. Si el
          rol no tiene ninguno de los dos, el contenedor queda vacío y no
          ocupa: es un flex sin alto propio. */}
      <div className="flex gap-2">
        <ComponentPermission codeIn={["product_attributes.create"]}>
          <Button variant="outline" onClick={onNewAttribute} className="gap-2">
            <Plus className="w-4 h-4" />
            Nuevo Atributo
          </Button>
        </ComponentPermission>
        <ComponentPermission codeIn={["product_terms.create"]}>
          <Button onClick={onNewTerm} className="gap-2">
            <List className="w-4 h-4" />
            Añadir Término
          </Button>
        </ComponentPermission>
      </div>
    </div>
  );
};

export default AttributesHeader;
