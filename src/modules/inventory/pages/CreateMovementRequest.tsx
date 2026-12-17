import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useCreateMovementRequest } from "../hooks/useCreateMovementRequest";
import CRequestSummary from "../components/create-movement-request/CRequestSummary";
import CRequestProductSearch from "../components/create-movement-request/CRequestProductSearch";
import CRequestProductTable from "../components/create-movement-request/CRequestProductTable";
import MovementSummarySkeleton from "../components/create-movement-request/MovementSummarySkeleton";

const CreateMovementRequest = () => {
  const {
    loadingInitial,
    loadingProducts,
    submitting,
    userSummary,
    warehouses,
    selectedWarehouse,
    reason,
    setReason,
    situationName,
    statusName,
    isOpen,
    setIsOpen,
    products,
    selectedProduct,
    selectedProducts,
    selectedIds,
    search,
    pagination,
    handleWarehouseChange,
    onSelectProduct,
    addProduct,
    removeProduct,
    handleQuantityChange,
    handleSearchChange,
    handlePageChange,
    sendRequest,
  } = useCreateMovementRequest();

  // Mientras llegan el usuario y los almacenes se ve la página con su cabecera
  // y la tarjeta en gris, no un «Cargando…» que la tape entera.
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">
          Solicitar inventario
        </h1>
        <div className="flex gap-3">
          <Link to="/inventory/movement-requests">
            <Button variant="outline">Cancelar</Button>
          </Link>
          <Button onClick={sendRequest} disabled={submitting || loadingInitial}>
            {submitting ? "Creando..." : "Crear Solicitud"}
          </Button>
        </div>
      </div>

      {loadingInitial ? (
        <MovementSummarySkeleton />
      ) : (
      <Card className="flex flex-col gap-4 p-6">
        <CRequestSummary
          userName={`${userSummary?.account_name || ""} ${userSummary?.account_last_name || ""} ${userSummary?.account_last_name2 || ""}`}
          userWarehouseName={userSummary?.warehouse_name || ""}
          warehouses={warehouses}
          selectedWarehouseId={selectedWarehouse?.id.toString()}
          reason={reason}
          statusName={statusName}
          situationName={situationName}
          onWarehouseChange={handleWarehouseChange}
          onReasonChange={setReason}
        />

        {selectedWarehouse && (
          <>
            <div className="flex flex-row gap-2">
              <CRequestProductSearch
                products={products}
                selectedIds={selectedIds}
                selectedProduct={selectedProduct}
                isLoading={loadingProducts}
                search={search}
                pagination={pagination}
                isOpen={isOpen}
                setIsOpen={setIsOpen}
                onSearchChange={handleSearchChange}
                onPageChange={handlePageChange}
                onSelectProduct={onSelectProduct}
              />
              <Button
                type="button"
                onClick={addProduct}
                disabled={!selectedProduct}
              >
                <Plus className="w-4 h-4 mr-2" /> Agregar
              </Button>
            </div>
            <p className="text-xs italic text-muted-foreground -mt-3">
              El inventario mostrado corresponde al almacén <span className="font-medium text-foreground">{selectedWarehouse?.name}</span>
            </p>

            <CRequestProductTable
              products={selectedProducts}
              sourceWarehouseName={selectedWarehouse?.name || ""}
              myWarehouseName={userSummary?.warehouse_name || ""}
              onQuantityChange={handleQuantityChange}
              onRemoveProduct={removeProduct}
            />
          </>
        )}
      </Card>
      )}
    </div>
  );
};

export default CreateMovementRequest;
