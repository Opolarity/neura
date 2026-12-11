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
  Table,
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
import { PageLoader } from "@/shared/components/page-loader";
import { useEditReturn } from "../hooks/useEditReturn";
import { formatCurrency } from "@/shared/utils/currency";
import { ReturnSelectionCambio } from "../components/returns/ReturnSelectionCambio";
import { ReturnSummary } from "../components/returns/ReturnSummary";
import { DVPProductsTable } from "../components/returns/DVPProductsTable";
import { OrderProductsInfoTable } from "../components/returns/OrderProductsInfoTable";
import { ReturnPaymentsCard } from "../components/returns/ReturnPaymentsCard";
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
    orderTotal,
    calculateReturnTotal,
    calculateExchangeTotal,
    handleSave,
  } = useEditReturn();

  if (loading) {
    return <PageLoader message="Cargando..." />;
  }

  const labels = getReturnLabels(returnTypeCode);
  const canEditLines = !productsReadOnly && returnTypeCode !== "DVT";
  const showPayments =
    returnPayments.direction !== "none" || returnPayments.savedPayments.length > 0;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/returns")}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-foreground">{labels.editTitle}</h1>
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
        <div className="flex gap-4">
          <Button variant="outline" onClick={() => navigate("/returns")}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Guardar
          </Button>
        </div>
      </div>

      <div className="grid gap-6">
        {/* Top row: payment (left, narrow) + info básica (right) */}
        <div
          className={`grid gap-6 items-start ${showPayments ? "lg:grid-cols-[minmax(0,1fr)_320px]" : ""}`}
        >
          {/* ── Información Básica ────────────────────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle>Información del Cliente</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>ID de Orden</Label>
                  <Input value={`#${displayOrderId}` || ""} disabled />
                </div>

                <div className="flex flex-col gap-1">
                  <Label>
                    Estado de orden al momento de retorno
                  </Label>
                  <Input value={orderSituationName || "—"} disabled />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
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

              <div className="flex items-center justify-between p-4 border rounded-lg">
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

          {/* ── Pagos ─────────────────────────────────────────────────── */}
          {showPayments && (
            <ReturnPaymentsCard
              state={returnPayments}
              paymentMethods={paymentMethods}
              businessAccounts={businessAccounts}
            />
          )}
        </div>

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
                      <Label>Productos de la Orden</Label>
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
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Producto</TableHead>
                                <TableHead>Variación</TableHead>
                                <TableHead>SKU</TableHead>
                                <TableHead>Cantidad</TableHead>
                                <TableHead>Precio Unitario</TableHead>
                                <TableHead>Total</TableHead>
                                {canEditLines && (
                                  <TableHead className="text-right">
                                    Acción
                                  </TableHead>
                                )}
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {returnProducts.map((product, index) => (
                                <TableRow key={index}>
                                  <TableCell>{product.product_name}</TableCell>
                                  <TableCell className="text-muted-foreground text-sm">
                                    {product.variation_name ?? ""}
                                  </TableCell>
                                  <TableCell>{product.sku}</TableCell>
                                  <TableCell>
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
                                        className="w-20"
                                      />
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    {formatCurrency(product.price)}
                                  </TableCell>
                                  <TableCell>
                                    {formatCurrency(
                                      product.price * product.quantity,
                                    )}
                                  </TableCell>
                                  {canEditLines && (
                                    <TableCell className="text-right">
                                      <Button
                                        variant="ghost"
                                        size="sm"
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
                          </Table>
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

        {!isFranchiseReturn && (
        <ReturnSummary
          isCAM={returnTypeCode === "CAM"}
          orderTotal={orderTotal}
          calculateReturnTotal={calculateReturnTotal}
          calculateExchangeTotal={calculateExchangeTotal}
          shippingReturn={shippingReturn}
          shippingCost={shippingCost}
          formatCurrency={formatCurrency}
        />
        )}
      </div>
    </div>
  );
};

export default EditReturn;
