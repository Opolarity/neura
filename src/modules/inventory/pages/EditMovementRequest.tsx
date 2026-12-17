import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { useEditMovementRequest } from "../hooks/useEditMovementRequest";
import CRequestSummary from "../components/create-movement-request/CRequestSummary";
import CRequestProductTable from "../components/create-movement-request/CRequestProductTable";
import RequestSituationsHistory from "../components/edit-movement-request/RequestSituationsHistory";
import RequestRemisionGuides from "../components/edit-movement-request/RequestRemisionGuides";
import EditMovementRequestSkeleton from "../components/edit-movement-request/EditMovementRequestSkeleton";

const EditMovementRequest = () => {
  const {
    requestId,
    loadingInitial,
    loadingProducts,
    userSummary,
    warehouses,
    selectedWarehouse,
    reason,
    setReason,
    situationName,
    statusName,
    situationsHistory,
    situationOptions,
    submittingNewSituation,
    generateNotes,
    submitNewSituation,
    quantitiesChanged,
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
    filteredSituationOptions,
    toggleDisapprove,
    isSourceWarehouseUser,
    isReadOnly,
    isQuantityReadOnly,
    inWarehouseName,
    currentSituationCode,
    outWarehouseId,
    inWarehouseId,
  } = useEditMovementRequest();

  // Mientras llega la solicitud se ve la página con su cabecera y la tarjeta
  // en gris, no un «Cargando…» que la tape entera.
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">
          Editar solicitud #{requestId}
        </h1>
        <div className="flex gap-3">
          <Link to="/inventory/movement-requests">
            <Button variant="outline">Volver</Button>
          </Link>
        </div>
      </div>

      {loadingInitial ? (
        <EditMovementRequestSkeleton />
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
          isEditMode
          editInWarehouseName={inWarehouseName}
          editOutWarehouseName={selectedWarehouse?.name || ""}
        />

        {selectedWarehouse && (
          <>
            <CRequestProductTable
              products={selectedProducts}
              sourceWarehouseName={selectedWarehouse?.name || ""}
              myWarehouseName={userSummary?.warehouse_name || ""}
              onQuantityChange={handleQuantityChange}
              onRemoveProduct={removeProduct}
              isEditMode
              isSourceWarehouseUser={isSourceWarehouseUser}
              onToggleDisapprove={toggleDisapprove}
              readOnly={isReadOnly}
              quantityReadOnly={isQuantityReadOnly}
            />

            {/* T-4: GRE electrónica; la genera quien envía con la solicitud en «Enviado» */}
            <RequestRemisionGuides
              requestId={Number(requestId)}
              canGenerate={currentSituationCode === "ENV" && isSourceWarehouseUser}
              fromWarehouseId={outWarehouseId}
              toWarehouseId={inWarehouseId}
              items={selectedProducts
                .filter((p) => !p.disapproved && (p.quantity ?? 0) > 0)
                .map((p) => {
                  const terms = (p.terms ?? []).map((t) => t.name).filter(Boolean).join("-");
                  return {
                    description: terms ? `${p.productTitle} (${terms})` : p.productTitle,
                    quantity: p.quantity ?? 0,
                  };
                })}
            />

            <RequestSituationsHistory
              situations={situationsHistory}
              situationOptions={filteredSituationOptions}
              generatedNotes={generateNotes()}
              onSubmitNewSituation={submitNewSituation}
              submitting={submittingNewSituation}
              quantitiesChanged={quantitiesChanged}
              userWarehouseId={userSummary?.warehouse_id ?? null}
              readOnly={isReadOnly}
            />
          </>
        )}
      </Card>
      )}
    </div>
  );
};

export default EditMovementRequest;
