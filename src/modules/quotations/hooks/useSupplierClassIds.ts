import { useEffect, useState } from "react";
import { supplierClassIdsApi } from "@/modules/suppliers/services/suppliers.service";

/**
 * Las clases de un proveedor. `null` mientras cargan; vacío si no tiene, si no
 * hay proveedor o si no se pudieron leer: en los tres casos toca preguntar.
 */
export const useSupplierClassIds = (supplierId: number | null): number[] | null => {
  const [loaded, setLoaded] = useState<{ supplierId: number; ids: number[] } | null>(null);

  useEffect(() => {
    if (supplierId === null) return;
    let current = true;
    supplierClassIdsApi(supplierId)
      .then((ids) => current && setLoaded({ supplierId, ids }))
      .catch((error) => {
        console.error("Error al cargar las clases del proveedor:", error);
        if (current) setLoaded({ supplierId, ids: [] });
      });
    return () => {
      current = false;
    };
  }, [supplierId]);

  if (supplierId === null) return NO_CLASSES;
  // Lo del proveedor anterior no vale mientras llega lo del nuevo.
  return loaded?.supplierId === supplierId ? loaded.ids : null;
};

const NO_CLASSES: number[] = [];
