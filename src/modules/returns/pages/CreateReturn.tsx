import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { formatCurrency } from "@/shared/utils/currency";

import { useCreateReturn } from "../hooks/useCreateReturn";
import { OrderSelectionDialog } from "../components/returns/OrderSelectionDialog";
import { ReturnProductsTable } from "../components/returns/ReturnProductsTable";
import { DVPProductsTable } from "../components/returns/DVPProductsTable";
import { OrderProductsInfoTable } from "../components/returns/OrderProductsInfoTable";
import { ReturnSummary } from "../components/returns/ReturnSummary";
import { ReturnSelectionCambio } from "../components/returns/ReturnSelectionCambio";
import { ReturnPaymentsCard } from "../components/returns/ReturnPaymentsCard";
import ReturnFormSkeleton from "../components/returns/ReturnFormSkeleton";
import { getReturnLabels } from "../utils/returnLabels";

const CreateReturn = () => {
  const navigate = useNavigate();
  const {
    loading,
    saving,
    showOrderModal,
    setShowOrderModal,
    returnTypes,
    situations,
    documentTypes,
    paymentMethods,
    businessAccounts,
    selectedOrder,
    parentReturnId,
    selectedReturnType,
    setSelectedReturnType,
    returnTypeCode,
    orderProducts,
    reason,
    setReason,
    documentType,
    setDocumentType,
    documentNumber,
    setDocumentNumber,
    shippingReturn,
    setShippingReturn,
    shippingCost,
    setShippingCost,
    situationId,
    setSituationId,
    returnPayments,
    returnProducts,
    exchangeProducts,
    orderSourceType,
    edgeSearch,
    edgePagination,
    edgeItems,
    edgeLoading,
    selectedEdgeItem,
    handleEdgeSourceChange,
    handleEdgeSearchChange,
    handleEdgePageChange,
    handleEdgeItemSelect,
    handleOrderSelect,
    toggleReturnProduct,
    removeReturnProduct,
    addExchangeProduct,
    removeExchangeProduct,
    updateExchangeProduct,
    orderTotal,
    orderSituationName,
    settlement,
    calculateReturnTotal,
    calculateExchangeTotal,
    handleSubmit,
  } = useCreateReturn();

  const isDVT = returnTypeCode === "DVT";
  const isDVP = returnTypeCode === "DVP";
  const isCAM = returnTypeCode === "CAM";
  const showPaymentSection = returnPayments.direction !== "none";
  const labels = getReturnLabels(returnTypeCode);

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
        returnTypes={returnTypes}
        selectedReturnType={selectedReturnType}
        onReturnTypeChange={setSelectedReturnType}
        edgeItems={edgeItems}
        edgePagination={edgePagination}
        edgeLoading={edgeLoading}
        edgeSearch={edgeSearch}
        onEdgeSearchChange={handleEdgeSearchChange}
        selectedEdgeItemId={selectedEdgeItem?.id}
        onEdgeItemSelect={handleEdgeItemSelect}
        onEdgePageChange={handleEdgePageChange}
        orderSourceType={orderSourceType}
        onOrderSourceTypeChange={handleEdgeSourceChange}
        onConfirm={handleOrderSelect}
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
        <form
          id="return-form"
          onSubmit={handleSubmit}
          className="flex flex-col gap-5 lg:flex-row"
        >
          <div className="flex-1 min-w-0 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Información Básica</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                  <div>
                    <Label>ID de Orden</Label>
                    <Input value={selectedOrder?.id || ""} disabled />
                    {parentReturnId && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Desde el cambio #{parentReturnId}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label title="Estado de la orden al momento del retorno">Estado de la orden</Label>
                    <Input value={orderSituationName || "—"} disabled />
                  </div>
                  <div>
                    <Label htmlFor="returnType">Tipo</Label>
                    <Select value={selectedReturnType} disabled={true}>
                      <SelectTrigger id="returnType" className="bg-muted">
                        <SelectValue placeholder="Seleccionar tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        {returnTypes.map((type) => (
                          <SelectItem key={type.id} value={type.id.toString()}>
                            {type.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                  <div>
                    <Label>Tipo de Documento</Label>
                    <Select
                      value={documentType}
                      onValueChange={setDocumentType}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {documentTypes.map((type) => (
                          <SelectItem key={type.id} value={type.id.toString()}>
                            {type.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Número de Documento</Label>
                    <Input
                      value={documentNumber}
                      onChange={(e) => setDocumentNumber(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label>Situación *</Label>
                    <Select
                      value={situationId}
                      onValueChange={setSituationId}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccione la situación" />
                      </SelectTrigger>
                      <SelectContent>
                        {situations.map((situation) => (
                          <SelectItem
                            key={situation.id}
                            value={situation.id.toString()}
                          >
                            {situation.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>{labels.reason} *</Label>
                  <Textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                    required
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 p-4 border rounded-lg">
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={shippingReturn}
                      onCheckedChange={setShippingReturn}
                      id="shipping-return"
                    />
                    <Label htmlFor="shipping-return">Devolver el envío</Label>
                  </div>
                  {shippingReturn && (
                    <div className="flex items-center gap-2">
                      <Label>Costo de envío:</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={shippingCost}
                        onChange={(e) =>
                          setShippingCost(parseFloat(e.target.value) || 0)
                        }
                        className="w-32"
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {isDVP ? (
              <Card>
                <CardContent className="pt-6 space-y-6">
                  <div>
                    <p className="text-base font-semibold mb-3">
                      Productos de la Orden
                    </p>
                    <DVPProductsTable
                      orderProducts={orderProducts}
                      returnProducts={returnProducts}
                      onAddProduct={toggleReturnProduct}
                      formatCurrency={currencyFormatter}
                    />
                  </div>

                  <div>
                    <p className="text-base font-semibold mb-3">
                      Productos a Devolver
                    </p>
                    <ReturnProductsTable
                      orderProducts={orderProducts}
                      returnProducts={returnProducts}
                      onQuantityChange={toggleReturnProduct}
                      isDVT={false}
                      isDVP
                      onRemoveProduct={removeReturnProduct}
                      formatCurrency={currencyFormatter}
                    />
                    {returnProducts.length > 0 && (
                      <div className="mt-4 text-right">
                        <p className="text-lg font-bold">
                          Valor de lo devuelto:{" "}
                          {formatCurrency(calculateReturnTotal())}
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : isDVT ? (
              <Card>
                <CardContent className="pt-6 space-y-6">
                  <div>
                    <p className="text-base font-semibold mb-3">
                      Productos de la Orden
                    </p>
                    <OrderProductsInfoTable
                      orderProducts={orderProducts}
                      formatCurrency={currencyFormatter}
                    />
                  </div>

                  <div>
                    <p className="text-base font-semibold mb-3">
                      Productos a Devolver
                      <span className="text-sm font-normal text-muted-foreground ml-2">
                        (Devolución Total - Todos los productos)
                      </span>
                    </p>
                    <ReturnProductsTable
                      orderProducts={orderProducts}
                      returnProducts={returnProducts}
                      onQuantityChange={toggleReturnProduct}
                      isDVT={true}
                      formatCurrency={currencyFormatter}
                    />
                    <div className="mt-4 text-right">
                      <p className="text-lg font-bold">
                        Valor de lo devuelto: {formatCurrency(calculateReturnTotal())}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : isCAM ? (
              <Card>
                <CardContent className="pt-6 space-y-6">
                  <div>
                    <p className="text-base font-semibold mb-3">
                      {parentReturnId ? `Productos del cambio #${parentReturnId}` : "Productos de la Orden"}
                    </p>
                    <DVPProductsTable
                      orderProducts={orderProducts}
                      returnProducts={returnProducts}
                      onAddProduct={toggleReturnProduct}
                      formatCurrency={currencyFormatter}
                    />
                  </div>

                  <div>
                    <p className="text-base font-semibold mb-3">
                      Productos a Devolver
                    </p>
                    <ReturnProductsTable
                      orderProducts={orderProducts}
                      returnProducts={returnProducts}
                      onQuantityChange={toggleReturnProduct}
                      isDVT={false}
                      isDVP
                      onRemoveProduct={removeReturnProduct}
                      formatCurrency={currencyFormatter}
                    />
                    {returnProducts.length > 0 && (
                      <div className="mt-4 text-right">
                        <p className="text-lg font-bold">
                          Valor de lo devuelto:{" "}
                          {formatCurrency(calculateReturnTotal())}
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-base font-semibold mb-3">
                      Productos de Cambio (Salida)
                    </p>
                    <ReturnSelectionCambio
                      exchangeProducts={exchangeProducts}
                      returnProducts={returnProducts}
                      onAddExchangeProduct={addExchangeProduct}
                      onUpdateProduct={updateExchangeProduct}
                      onRemoveProduct={removeExchangeProduct}
                      formatCurrency={currencyFormatter}
                      embeddedMode
                    />
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Productos a Devolver</CardTitle>
                </CardHeader>
                <CardContent>
                  <ReturnProductsTable
                    orderProducts={orderProducts}
                    returnProducts={returnProducts}
                    onQuantityChange={toggleReturnProduct}
                    isDVT={false}
                    formatCurrency={currencyFormatter}
                  />
                  <div className="mt-4 text-right">
                    <p className="text-lg font-bold">
                      Valor de lo devuelto: {formatCurrency(calculateReturnTotal())}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Columna lateral: lo que resulta de la operación y cómo se paga.
              Queda fija mientras se recorren los productos; si no cabe en el alto
              de la pantalla, se desplaza por su cuenta. */}
          <div className="w-full shrink-0 space-y-5 lg:sticky lg:top-4 lg:h-fit lg:max-h-[calc(100dvh-6rem)] lg:w-80 lg:overflow-y-auto">
            <ReturnSummary
              isCAM={isCAM}
              settlement={settlement}
              orderTotal={orderTotal}
              calculateReturnTotal={calculateReturnTotal}
              calculateExchangeTotal={calculateExchangeTotal}
              shippingReturn={shippingReturn}
              shippingCost={shippingCost}
              formatCurrency={currencyFormatter}
            />

            {showPaymentSection && (
              <ReturnPaymentsCard
                state={returnPayments}
                paymentMethods={paymentMethods}
                businessAccounts={businessAccounts}
              />
            )}
          </div>
        </form>
        )}
      </div>
    </>
  );
};

export default CreateReturn;
