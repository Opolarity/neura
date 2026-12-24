import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft } from "lucide-react";
import { formatCurrency } from "@/shared/utils/currency";
import { useCreateReturn } from "../hooks/useCreateReturn";
import { OrderSelectionDialog } from "../components/returns/OrderSelectionDialog";
import ReturnFormSkeleton from "../components/returns/ReturnFormSkeleton";
import { getReturnLabels } from "../utils/returnLabels";
import { NEW_RETURN_TITLES, type ReturnTypeCode } from "../utils/returnableOrder";
import { CreateReturnForm } from "../components/returns/CreateReturnForm";

const CreateReturn = () => {
  const navigate = useNavigate();
  // El menú de la lista trae el tipo; sin él se elige junto con el pedido.
  const [searchParams] = useSearchParams();
  const typeParam = searchParams.get("tipo");
  const typeCode = typeParam && typeParam in NEW_RETURN_TITLES ? (typeParam as ReturnTypeCode) : null;
  const state = useCreateReturn({ typeCode });
  const {
    loading,
    saving,
    showOrderModal,
    setShowOrderModal,
    returnTypes,
    returnTypeCode,
    orders,
    ordersSearch,
    ordersPagination,
    ordersLoading,
    pickedOrder,
    confirmingKey,
    handleOrdersSearch,
    handleOrdersPageChange,
    setPickedOrder,
    handleChoose,
  } = state;

  const labels = getReturnLabels(returnTypeCode || (typeCode ?? ""));

  const currencyFormatter = (amount: number) => formatCurrency(amount);

  return (
    <>
      <OrderSelectionDialog
        // El modal sale cuando ya están los tipos y las situaciones, como antes.
        open={showOrderModal && !loading}
        onOpenChange={(open) => {
          setShowOrderModal(open);
          if (!open) navigate("/returns");
        }}
        typeCode={typeCode}
        orders={orders}
        pagination={ordersPagination}
        loading={ordersLoading}
        search={ordersSearch}
        onSearch={handleOrdersSearch}
        onPageChange={handleOrdersPageChange}
        selected={pickedOrder}
        onSelect={setPickedOrder}
        returnTypes={returnTypes}
        confirmingKey={confirmingKey}
        onChoose={handleChoose}
        formatCurrency={currencyFormatter}
      />

      <div className="space-y-6 min-w-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/returns")}
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="text-2xl font-bold text-foreground">{labels.newTitle}</h1>
          </div>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/returns")}
            >
              Cancelar
            </Button>
            <Button type="submit" form="return-form" disabled={saving || loading}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {labels.createAction}
            </Button>
          </div>
        </div>

        {/* Mientras llegan los datos se ven las Cards en gris, no un spinner que
            tape la página: la cabecera ya es la real. */}
        {loading ? (
          <ReturnFormSkeleton
            infoTitle="Información Básica"
            productsTitle="Productos a Devolver"
            summaryTitle="Resumen de Devolución"
          />
        ) : (
          <CreateReturnForm state={state} />
        )}
      </div>
    </>
  );
};

export default CreateReturn;
