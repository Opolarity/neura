import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar";
import { useMovementClasses } from "../hooks/useMovementClasses";
import MovementClassesTable from "../components/movement-classes/MovementClassesTable";
import { MovementClassFormDialog } from "../components/movement-classes/MovementClassFormDialog";

const MovementClassesPage = () => {
  const {
    classes,
    loading,
    saving,
    editingItem,
    openFormModal,
    pagination,
    handleEditItemChange,
    handleOpenChange,
    saveMovementClass,
    deactivateMovementClass,
    handlePageChange,
    handlePageSizeChange,
  } = useMovementClasses();

  return (
    <div className="h-full min-h-0 flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-foreground">Clases de movimiento</h1>
        <Button
          className="gap-2"
          onClick={() => {
            handleEditItemChange(null);
            handleOpenChange(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Crear Clase
        </Button>
      </div>

      <Card className="flex flex-col min-h-0 overflow-hidden">
        <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
          <MovementClassesTable
            loading={loading}
            pageSize={pagination.p_size}
            classes={classes}
            onEditItem={handleEditItemChange}
            onOpenChange={handleOpenChange}
            onDeactivate={deactivateMovementClass}
          />
        </CardContent>
        <CardFooter>
          <PaginationBar
            pagination={pagination}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </CardFooter>
      </Card>

      <MovementClassFormDialog
        key={editingItem?.id ?? "new"}
        open={openFormModal}
        item={editingItem}
        saving={saving}
        onSaved={saveMovementClass}
        onOpenChange={handleOpenChange}
      />
    </div>
  );
};

export default MovementClassesPage;
