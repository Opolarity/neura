import { useState } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ComponentPermission } from "@/shared/components/component-permission";

import { useMovements } from "../hooks/useMovements";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar";
import MovementsTable from "../components/movements/MovementsTable";
import MovementsFilterBar from "../components/movements/MovementsFilterBar";
import MovementsFilterModal from "../components/movements/MovementsFilterModal";
import MovementsDetailModal from "../components/movements/MovementsDetailModal";

const Movements = () => {
  const [selectedMovementId, setSelectedMovementId] = useState<number | null>(null);

  const {
    movements,
    movementsTypes,
    warehouses,
    users,
    loading,
    search,
    pagination,
    filters,
    isOpenFilterModal,
    hasActiveFilters,
    onOrderChange,
    onOpenFilterModal,
    onCloseFilterModal,
    onApplyFilterModal,
    onSearchChange,
    onPageChange,
    onPageSizeChange,
  } = useMovements();

  return (
    <div className="h-full min-h-0 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Movimientos de inventario</h1>
        <ComponentPermission codeIn={["inventory_movements.create"]}>
          <Button asChild>
            <Link to="/inventory/movements/create">
              <Plus className="w-4 h-4" />
              Crear movimiento
            </Link>
          </Button>
        </ComponentPermission>
      </div>

      <Card className="flex flex-col min-h-0 overflow-hidden">
        <CardHeader className="!p-4">
          <MovementsFilterBar
            search={search}
            onSearchChange={onSearchChange}
            onOpen={onOpenFilterModal}
            hasActiveFilters={hasActiveFilters}
            order={filters.order || "desc"}
            onOrderChange={onOrderChange}
          />
        </CardHeader>

        <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
          <MovementsTable
            movements={movements}
            loading={loading}
            pageSize={pagination.p_size}
            onViewDetail={(id) => setSelectedMovementId(id)}
          />
        </CardContent>

        <CardFooter className="!p-0">
          <PaginationBar
            pagination={pagination}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
          />
        </CardFooter>
      </Card>

      <MovementsFilterModal
        filters={filters}
        warehouses={warehouses}
        users={users}
        movementsTypes={movementsTypes}
        isOpen={isOpenFilterModal}
        onClose={onCloseFilterModal}
        onApply={onApplyFilterModal}
      />

      <MovementsDetailModal
        movementId={selectedMovementId}
        onClose={() => setSelectedMovementId(null)}
      />
    </div>
  );
};

export default Movements;