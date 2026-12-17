import { Checkbox } from "@/components/ui/checkbox";
import type { RowKey, RowSelection } from "./useRowSelection";

interface SelectionCheckboxProps {
  selection: RowSelection;
  /** La fila, o las filas de un grupo. Sin esto es la de la cabecera: la página visible. */
  rowKeys?: RowKey[];
  label?: string;
}

/** Casilla de selección de un listado; va en la primera columna (`w-12`). */
export const SelectionCheckbox = ({
  selection,
  rowKeys = selection.pageKeys,
  label = "Seleccionar las filas de esta página",
}: SelectionCheckboxProps) => (
  <Checkbox
    aria-label={label}
    disabled={rowKeys.length === 0}
    checked={selection.stateOf(rowKeys)}
    onCheckedChange={(checked) => selection.toggle(rowKeys, checked === true)}
    // Hay filas que se despliegan al hacer clic.
    onClick={(event) => event.stopPropagation()}
  />
);
