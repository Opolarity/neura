import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Loader2,
  ArrowLeft,
  Trash2,
} from "lucide-react";
import { SkeletonBlock } from "@/shared/components/page-skeleton";
import { useEditReturn } from "../hooks/useEditReturn";
import { formatCurrency } from "@/shared/utils/currency";
import { ReturnSelectionCambio } from "../components/returns/ReturnSelectionCambio";
import { ReturnSummary } from "../components/returns/ReturnSummary";
import { DVPProductsTable } from "../components/returns/DVPProductsTable";
import { OrderProductsInfoTable } from "../components/returns/OrderProductsInfoTable";
import { ReturnPaymentsCard } from "../components/returns/ReturnPaymentsCard";
import {
  LineCell,
  MoneyCell,
  MoneyHead,
  ProductCell,
  ReturnLinesTable,
} from "../components/returns/ReturnLinesTable";
import ReturnFormSkeleton from "../components/returns/ReturnFormSkeleton";
import { getReturnLabels } from "../utils/returnLabels";

const EditReturn = () => {
  const navigate = useNavigate();
  const {
    loading,
    saving,
    situations,
    documentTypes,
    returnTypes,
    selectedReturnType,
    returnTypeCode,
    orderSituationName,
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
    returnProducts,
    exchangeProducts,
    paymentMethods,
    businessAccounts,
    returnPayments,
    addReturnProduct,
    removeReturnProduct,
    updateReturnProductQuantity,
    addExchangeProduct,
    removeExchangeProduct,
    updateExchangeProduct,
    isReadOnly,
    onlyPayments,
    productsReadOnly,
    isFranchiseReturn,
    franchiseCode,
    displayOrderId,
    parentReturnId,
    orderTotal,
    settlement,
    calculateReturnTotal,
    calculateExchangeTotal,
    handleSave,
  } = useEditReturn();

  const labels = getReturnLabels(returnTypeCode);
  const canEditLines = !productsReadOnly && returnTypeCode !== "DVT";
  const showPayments =
    returnPayments.direction !== "none" || returnPayments.savedPayments.length > 0;

  const hasSidebar = !isFranchiseReturn || showPayments;

  return (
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
          <div>
            <div className="flex items-center gap-3">
              {/* Si es devolución o cambio se sabe recién con los datos. */}
              <h1 className="text-2xl font-bold text-foreground">
                {loading ? (
                  <span className="flex items-center gap-2">
                    Editar <SkeletonBlock className="h-7 w-32" />
                  </span>
                ) : (
                  labels.editTitle
                )}
              </h1>
              {isFranchiseReturn && (
                <Badge variant="secondary">Franquiciado · {franchiseCode}</Badge>
              )}
            </div>
            {/* No es descripción: avisa de por qué el formulario está bloqueado. */}
            {onlyPayments && (
              <p className="text-sm text-muted-foreground mt-1">
                {returnTypeCode === "CAM" ? "Cambio aceptado" : "Devolución aceptada"}: solo se pueden registrar pagos
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => navigate("/returns")}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving || loading}>
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Guardar
          </Button>
        </div>
      </div>

      {/* Mientras llegan los datos se ven las Cards en gris, no un «Cargando…»
          que tape la página: la cabecera ya es la real. */}
      {loading ? (
        <ReturnFormSkeleton infoTitle="Información del Cliente" />
      ) : (
      <div className="flex flex-col gap-5 lg:flex-row">
        <div className="flex-1 min-w-0 space-y-6">
          {/* ── Información Básica ────────────────────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle>Información del Cliente</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                <div>
                  <Label>ID de Orden</Label>
                  <Input value={`#${displayOrderId}`} disabled />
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
                  <Label htmlFor="documentType">Tipo de Documento</Label>
                  <Select
                    value={documentType}
                    onValueChange={setDocumentType}
                    disabled={productsReadOnly}
                  >
                    <SelectTrigger id="documentType">
                      <SelectValue placeholder="Seleccionar tipo" />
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
                  <Label htmlFor="documentNumber">Número de Documento</Label>
                  <Input
                    id="documentNumber"
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                    disabled={productsReadOnly}
                  />
                </div>
                <div>
                  <Label htmlFor="situation">Situación *</Label>
                  <Select
                    value={situationId}
                    onValueChange={setSituationId}
                    disabled={isReadOnly}
                  >
                    <SelectTrigger id="situation">
                      <SelectValue placeholder="Seleccionar situación" />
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
                <Label htmlFor="reason">{labels.reason} *</Label>
                <Textarea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={labels.reasonPlaceholder}
                  disabled={isReadOnly}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 p-4 border rounded-lg">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="shippingReturn"
                    checked={shippingReturn}
                    onCheckedChange={setShippingReturn}
                    disabled={productsReadOnly}
                  />
                  <Label htmlFor="shippingReturn">Envío a devolver</Label>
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

          {/* ── Productos a Devolver ─────────────────────────────────────── */}
          {(returnTypeCode === "DVT" ||
            returnTypeCode === "DVP" ||
            returnTypeCode === "CAM") && (
            <Card>
              <CardContent className="pt-6 space-y-6">
                <div className="space-y-4">
                  {(returnTypeCode === "DVT" ||
                    returnTypeCode === "DVP" ||
                    returnTypeCode === "CAM") && (
                    <>
                      {isFranchiseReturn ? (
                        <p className="text-sm text-muted-foreground">
                          Devolución registrada por el franquiciado. Las cantidades solo
                          se cambian desde su sistema; aquí se registra la nota y se
                          acepta o se anula.
                        </p>
                      ) : (
                      <div>
                        <Label>
                          {parentReturnId ? `Productos del cambio #${parentReturnId}` : "Productos de la Orden"}
                        </Label>
                        <div className="mt-2">
                          {returnTypeCode === "DVT" ? (
                            <OrderProductsInfoTable
                              orderProducts={orderProducts}
                              formatCurrency={formatCurrency}
                            />
                          ) : (
                            <DVPProductsTable
                              orderProducts={orderProducts}
                              returnProducts={returnProducts}
                              onAddProduct={addReturnProduct}
                              formatCurrency={formatCurrency}
                              isReadOnly={isReadOnly}
                            />
                          )}
                        </div>
                      </div>
                      )}

                      {returnProducts.length > 0 && (
                        <div>
                          <Label>Productos Seleccionados</Label>
                          <div className="border rounded-lg mt-2">
                            <ReturnLinesTable>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Producto</TableHead>
                                  <MoneyHead>Precio unitario</MoneyHead>
                                  <TableHead>Cantidad</TableHead>
                                  <MoneyHead>Subtotal</MoneyHead>
                                  {canEditLines && <TableHead aria-label="Quitar" />}
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {returnProducts.map((product, index) => (
                                  <TableRow key={index}>
                                    <ProductCell
                                      name={product.product_name}
                                      variation={product.variation_name}
                                      sku={product.sku}
                                    />
                                    <MoneyCell label="Precio unitario">
                                      {formatCurrency(product.price)}
                                    </MoneyCell>
                                    <LineCell label="Cantidad">
                                      {!canEditLines ? (
                                        product.quantity
                                      ) : (
                                        <Input
                                          type="number"
                                          min="1"
                                          value={product.quantity}
                                          onChange={(e) =>
                                            updateReturnProductQuantity(
                                              index,
                                              Number(e.target.value),
                                            )
                                          }
                                          className="w-16"
                                        />
                                      )}
                                    </LineCell>
                                    <MoneyCell label="Subtotal" className="font-semibold">
                                      {formatCurrency(product.price * product.quantity)}
                                    </MoneyCell>
                                    {canEditLines && (
                                      <TableCell>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() =>
                                            removeReturnProduct(index)
                                          }
                                        >
                                          <Trash2 className="w-4 h-4 text-destructive" />
                                        </Button>
                                      </TableCell>
                                    )}
                                  </TableRow>
                                ))}
                              </TableBody>
                            </ReturnLinesTable>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── Productos de Cambio ──────────────────────────────────────── */}
          {returnTypeCode === "CAM" && (
            <ReturnSelectionCambio
              exchangeProducts={exchangeProducts}
              returnProducts={returnProducts}
              onAddExchangeProduct={addExchangeProduct}
              onUpdateProduct={updateExchangeProduct}
              onRemoveProduct={removeExchangeProduct}
              formatCurrency={formatCurrency}
              isReadOnly={isReadOnly}
            />
          )}
        </div>

        {/* Columna lateral: lo que resulta de la operación y cómo se paga.
            Queda fija mientras se recorren los productos; si no cabe en el alto
            de la pantalla, se desplaza por su cuenta. */}
        {hasSidebar && (
          <div className="w-full shrink-0 space-y-5 lg:sticky lg:top-4 lg:h-fit lg:max-h-[calc(100dvh-6rem)] lg:w-80 lg:overflow-y-auto">
            {!isFranchiseReturn && (
              <ReturnSummary
                isCAM={returnTypeCode === "CAM"}
                settlement={settlement}
                orderTotal={orderTotal}
                calculateReturnTotal={calculateReturnTotal}
                calculateExchangeTotal={calculateExchangeTotal}
                shippingReturn={shippingReturn}
                shippingCost={shippingCost}
                formatCurrency={formatCurrency}
              />
            )}

            {showPayments && (
              <ReturnPaymentsCard
                state={returnPayments}
                paymentMethods={paymentMethods}
                businessAccounts={businessAccounts}
              />
            )}
          </div>
        )}
      </div>
      )}
    </div>
  );
};

export default EditReturn;
