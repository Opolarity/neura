import React, { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateField } from "@/shared/components/date-range";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Portal as TooltipPortal } from "@radix-ui/react-tooltip";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Loader2,
  Plus,
  Minus,
  Trash2,
  ArrowLeft,
  Package,
  User,
  Truck,
  Receipt,
  Search,
  Settings,
  Upload,
  CreditCard,
  MessageSquare,
  Paperclip,
  Send,
  X,
  Image as ImageIcon,
  Warehouse,
  Lock,
  Info,
} from "lucide-react";
import { useCreateSale } from "../hooks/useCreateSale";
import { ProductVariationSelector } from "@/shared/components/product-variation-selector";
import { cn } from "@/shared/utils/utils";
import { formatCurrency, calculateLineSubtotal } from "../utils";
import { ruleApplicationLabel, ruleSavingKey } from "../rules/ruleSavings";
import { CommitNumberInput } from "../components/CommitNumberInput";
import { DiscountUnitToggle } from "../components/DiscountUnitToggle";
import {
  clampPercent,
  formatPercent,
  type DiscountUnit,
} from "../utils/percentDiscount";
import { getSalePaymentStatus } from "../utils/salePaymentStatus";
import { SalePaymentStatusBadge } from "../components/sales/SalePaymentStatusBadge";
import { generateDeliveryLabel } from "../utils/generateDeliveryLabel";
import { generateRemisionGuide } from "../utils/generateRemisionGuide";
import { generateSaleExcel } from "../utils/generateSaleExcel";
import { useToast } from "@/hooks/use-toast";
import { VoucherPreviewModal } from "../components/sales/VoucherPreviewModal";
import CreateSaleSkeleton from "../components/sales/CreateSaleSkeleton";
import { SalesHistoryModal } from "../components/SalesHistoryModal";
import { SalesInvoicesModal } from "../components/SalesInvoicesModal";
import { SalesReturnsModal } from "../components/SalesReturnsModal";
import { SalesCambiosModal } from "../components/SalesCambiosModal";
import { CancelOrderModal } from "../components/CancelOrderModal";
import { getOrdersSituationsById } from "../services";
import { getOrdersSituationsByIdAdapter } from "../adapters";
import placeholderImage from "@/assets/product-placeholder.png";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar";
import { useAuth } from "@/modules/auth";
import { WhatsAppIcon } from "@/shared/components/WhatsAppIcon";
import { shippingRuleName } from "../rules/shippingRule";
import { CouponInput } from "../components/CouponInput";
import { CourierShippingSection } from "../components/sales/courier/CourierShippingSection";
import { CashOnDeliverySection } from "../components/sales/courier/CashOnDeliverySection";
import { useCashOnDelivery } from "../hooks/useCashOnDelivery";
import { useCourierShipment } from "../hooks/useCourierShipment";
import { COURIER_NAMES } from "../types/Couriers.types";
import {
  freightNotice,
  getPendingBalance,
  paymentNotice,
} from "../utils/couriers";

const hasHtmlTags = (text: string) => /<\/?[a-z][\s\S]*>/i.test(text);

const WhatsAppSendButton = ({
  phone,
  orderId,
  customerName,
}: {
  phone?: string | null;
  orderId?: number | null;
  customerName?: string | null;
}) => {
  if (!orderId || !phone) return null;

  return (
    <Button asChild size="icon" className="flex-shrink-0 bg-[#25D366] hover:bg-[#25D366]">
      <a
        href={`https://api.whatsapp.com/send?phone=${phone}&text=Hola%20${customerName ?? "Crew"}%20%F0%9F%91%BD%F0%9F%91%8B%20Te%20comento%20que%20tu%20pedido%20${orderId}%20est%C3%A1%20siendo%20procesado%20%F0%9F%9A%80.%20En%20un%20momento%20pasaremos%20a%20armar%20tu%20pedido%20%F0%9F%93%A6.`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <WhatsAppIcon className="h-6 w-6 text-white" />
      </a>
    </Button>
  );
};

const CreateSale = () => {
  const { user } = useAuth();
  const {
    loading,
    saving,
    searchingClient,
    formData,
    products,
    payments,
    currentPayment,
    orderSituation,
    salesData,
    clientFound,
    selectedVariation,
    selectedStockTypeId,
    showPriceListModal,
    priceLists,
    priceListsLoading,
    userWarehouseId,
    userWarehouseName,
    userBranchAddress,
    loadingWarehouse,
    allShippingCosts,
    availableShippingCosts,
    filteredStates,
    filteredCities,
    filteredNeighborhoods,
    subtotal,
    discountAmount,
    productDiscountAmount,
    total,
    orderId,
    isPersonaJuridica,
    isPhySituation,
    isComSituation,
    isVirSituation,
    filteredSituations,
    handleSituationChange,
    cancelModalOpen,
    setCancelModalOpen,
    cancelPaidAmount,
    cancelling,
    confirmCancelOrder,
    availableSaleTypes,
    filteredPaymentMethods,
    allPaymentMethods,
    isAnonymousPurchase,
    isConsignment,
    sendingToFranchisee,
    sendedToFranchiseAt,
    sendedToFranchiseBy,
    isCompleted,
    clientHasTenantReference,
    clientWithoutNeura,
    needsBusinessAccountSelect,
    needsChangeBusinessAccountSelect,
    businessAccounts,
    // Change entries
    changeEntries,
    currentChangeEntry,
    // Notes state
    notes,
    newNoteText,
    noteImagePreview,
    // Actions
    setOrderSituation,
    setSelectedVariation,
    handleStockTypeChange,
    handleInputChange,
    handlePaymentChange,
    addPayment,
    removePayment,
    handleSearchClient,
    handleSelectPriceList,
    handleAnonymousToggle,
    handleConsignmentToggle,
    handleSendToFranchisee,
    addProduct,
    handleBarcodeScan,
    removeProduct,
    updateProduct,
    handleSubmit,
    requestSaveInPlace,
    navigate,
    // Notes actions
    setNewNoteText,
    addNote,
    removeNote,
    handleNoteImageSelect,
    removeNoteImage,
    // Change entry actions
    handleChangeEntryChange,
    handleChangeVoucherSelect,
    removeChangeVoucher,
    addChangeEntry,
    removeChangeEntry,
    // Voucher actions
    handleVoucherSelect,
    removeVoucher,
    handleExistingPaymentVoucherSelect,
    removeExistingPaymentVoucher,
    historyModalOpen,
    createdOrderId,
    orderSituationTable,
    setHistoryModalOpen,
    // Order discounts
    orderDiscounts,
    addOrderDiscount,
    removeOrderDiscount,
    confirmPayment,
    // Applied price rules
    appliedRules,
    shippingRule,
    ruleApplications,
    includedRuleSavings,
    variationRuleSavings,
    shippingCostBeforeRule,
    couponCode,
    couponError,
    applyCoupon,
    removeCoupon,
    clearCouponError,
    isDirty,
    // Returns
    orderReturns,
    orderRefunded,
    customerPoints,
    savedPriceRules,
    // Products unlock (VIR situation)
    productsUnlocked,
    setProductsUnlocked,
    // Products table pagination
    paginatedTableProducts,
    productsTablePagination,
    handleProductsTablePageChange,
    handleProductsTableSizeChange,
    productsTableSearchQuery,
    handleProductsTableSearchChange,
    // Signals
    lastSavedAt,
  } = useCreateSale();

  // Contra entrega y courier (Olva / Shalom), ver services/Couriers.service.ts.
  const pendingBalance = getPendingBalance(payments, total);
  const { cod, saveCod } = useCashOnDelivery(createdOrderId ?? null);
  const { shipment: courierShipment } = useCourierShipment(createdOrderId ?? null);
  // Con courier aplicado, el método de envío de la venta es Olva / Shalom.
  const courierMethodName = courierShipment
    ? COURIER_NAMES[courierShipment.option.courier]
    : null;
  const codActive = !!cod?.enabled && pendingBalance > 0;

  const [invoicesModalOpen, setInvoicesModalOpen] = useState(false);
  const [returnsModalOpen, setReturnsModalOpen] = useState(false);
  const [cambiosModalOpen, setCambiosModalOpen] = useState(false);
  const [franchiseProductsModalOpen, setFranchiseProductsModalOpen] =
    useState(false);

  // REB-HDN (Reembolsado) cuenta como retorno fisico: sp_create_return solo
  // mueve la orden a ese estado cuando venia de la rama PHY, asi que un retorno
  // creado sobre una orden ya reembolsada es la continuacion de ese mismo flujo.
  // Sin este caso el retorno no entraba ni en phyReturns ni en cambiosReturns y
  // quedaba invisible en los dos pop-ups.
  const phyReturns = orderReturns.filter(
    (r) =>
      r.order_situation_code?.includes("PHY") ||
      r.order_situation_code === "REB-HDN",
  );
  const cambiosReturns = orderReturns.filter((r) =>
    r.order_situation_code?.includes("VIR"),
  );
  const [showAddDiscount, setShowAddDiscount] = useState(false);
  const [newDiscountName, setNewDiscountName] = useState("");
  const [newDiscountAmount, setNewDiscountAmount] = useState("");
  // El signo lo elige el usuario en el toggle, no lo escribe en el monto: negativo
  // resta del total y positivo suma, igual que en el POS y que el recálculo del backend.
  const [newDiscountSign, setNewDiscountSign] = useState<"negative" | "positive">(
    "negative",
  );
  // S-379: el ajuste se escribe en soles o en % del subtotal.
  const [newDiscountUnit, setNewDiscountUnit] = useState<DiscountUnit>("amount");
  // El tooltip del toggle de signo se abre solo al desplegar el formulario, para
  // avisar que ese botón cambia el símbolo; luego se comporta como cualquier tooltip.
  const [signTooltipOpen, setSignTooltipOpen] = useState(false);
  useEffect(() => {
    if (!showAddDiscount) {
      setSignTooltipOpen(false);
      return;
    }
    const t = setTimeout(() => setSignTooltipOpen(false), 4000);
    return () => clearTimeout(t);
  }, [showAddDiscount]);
  const [productsTableSearchInput, setProductsTableSearchInput] = useState("");
  const [franchiseProductsPage, setFranchiseProductsPage] = useState(1);
  const [franchiseProductsPageSize, setFranchiseProductsPageSize] = useState(20);
  const [franchiseProductsSearchInput, setFranchiseProductsSearchInput] = useState("");
  const [franchiseProductsSearchQuery, setFranchiseProductsSearchQuery] = useState("");

  const [tempPriceListId, setTempPriceListId] = useState<string>("");
  const [tempSaleTypeId, setTempSaleTypeId] = useState<string>("");
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [selectedVoucherPreview, setSelectedVoucherPreview] = useState<
    string[]
  >([]);
  const [selectedVoucherCompleted, setSelectedVoucherCompleted] =
    useState<boolean>(false);
  const [selectedVoucherPaymentId, setSelectedVoucherPaymentId] = useState<
    string | null
  >(null);
  const [selectedExistingPaymentId, setSelectedExistingPaymentId] = useState<
    string | null
  >(null);
  const [highlightedRowIndex, setHighlightedRowIndex] = useState<number | null>(
    null,
  );
  const noteFileInputRef = useRef<HTMLInputElement>(null);
  const voucherFileInputRef = useRef<HTMLInputElement>(null);
  const changeVoucherFileInputRef = useRef<HTMLInputElement>(null);
  const existingPaymentVoucherInputRef = useRef<HTMLInputElement>(null);
  const isAcceptingRef = useRef(false);
  const { toast } = useToast();

  const filteredFranchiseProducts = useMemo(() => {
    const query = franchiseProductsSearchQuery.trim().toLowerCase();
    if (!query) return products;
    return products.filter((p) =>
      [p.productName, p.variationName, p.sku]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(query)),
    );
  }, [products, franchiseProductsSearchQuery]);

  const paginatedFranchiseProducts = useMemo(() => {
    const start = (franchiseProductsPage - 1) * franchiseProductsPageSize;
    return filteredFranchiseProducts.slice(start, start + franchiseProductsPageSize);
  }, [filteredFranchiseProducts, franchiseProductsPage, franchiseProductsPageSize]);

  // Get selected price list name
  const selectedPriceListName = useMemo(() => {
    if (!formData.priceListId) return null;
    const found = priceLists.find(
      (pl) => pl.id.toString() === formData.priceListId,
    );
    return found?.name || null;
  }, [formData.priceListId, priceLists]);

  //Vuelto = Pagado - Total
  const totalPaid = payments.reduce((acc, payment) => {
    if (payment.completed !== true) return acc
    return acc + (parseFloat(payment.amount) || 0);
  }, 0);

  const changeAmount = totalPaid - total;

  // Format note date
  const formatNoteDate = (date: Date) => {
    return new Intl.DateTimeFormat("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  // Handle note file input change
  const handleNoteFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleNoteImageSelect(file);
    }
  };

  // Handle send note on Enter key
  const handleNoteKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      addNote();
    }
  };

  return (
    <div className="space-y-6">
      {/* Sale Settings Modal */}
      <Dialog
        // El modal sale cuando ya cargó el formulario, como antes.
        open={showPriceListModal && !loading}
        onOpenChange={(isOpenValue) => {
          if (!isOpenValue && !isAcceptingRef.current) {
            navigate("/sales");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Ajustes de venta
            </DialogTitle>
            <DialogDescription>
              Configure los ajustes iniciales para esta venta
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {priceListsLoading || loadingWarehouse ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : (
              <>
                {/* Price List Select */}
                <div className="space-y-1">
                  <Label>Lista de precios</Label>
                  {priceLists.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-2">
                      No hay listas de precios disponibles
                    </p>
                  ) : (
                    <Select
                      value={tempPriceListId}
                      onValueChange={setTempPriceListId}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Seleccione una lista de precios" />
                      </SelectTrigger>
                      <SelectContent>
                        {priceLists.map((priceList) => (
                          <SelectItem
                            key={priceList.id}
                            value={priceList.id.toString()}
                          >
                            {priceList.name}{" "}
                            {priceList.code && `(${priceList.code})`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Warehouse Select (Locked) */}
                <div className="space-y-1">
                  <Label>Almacén</Label>
                  <Select value={userWarehouseId?.toString() || ""} disabled>
                    <SelectTrigger className="w-full bg-muted cursor-not-allowed">
                      <SelectValue>
                        {userWarehouseName || "Sin almacén asignado"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {userWarehouseId && (
                        <SelectItem value={userWarehouseId.toString()}>
                          {userWarehouseName}
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Sale Channel Select */}
                <div className="space-y-1">
                  <Label>Canal de Venta</Label>
                  {availableSaleTypes.length > 0 ? (
                    <Select
                      value={tempSaleTypeId}
                      onValueChange={setTempSaleTypeId}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Seleccione un canal de venta" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableSaleTypes.map((st) => (
                          <SelectItem key={st.id} value={st.id.toString()}>
                            {st.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm text-muted-foreground py-2">
                      No hay canales de venta disponibles
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2 select-none">
            <Button variant="outline" onClick={() => navigate("/sales")}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                isAcceptingRef.current = true;
                handleSelectPriceList(tempPriceListId, tempSaleTypeId);
              }}
              disabled={!tempPriceListId || !userWarehouseId || !tempSaleTypeId}
            >
              Aceptar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/sales")}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold text-foreground">
            {orderId ? "Editar venta" : "Crear venta"}
          </h1>
        </div>
        <div className="flex flex-wrap gap-3 select-none">
          {cambiosReturns.length > 0 && (
            <Button variant="outline" onClick={() => setCambiosModalOpen(true)}>
              Cambios
            </Button>
          )}
          {phyReturns.length > 0 && (
            <Button variant="outline" onClick={() => setReturnsModalOpen(true)}>
              Retornos
            </Button>
          )}
          <Button variant="outline" onClick={() => navigate("/sales")}>
            Cancelar
          </Button>
          {isConsignment && isCompleted && !sendedToFranchiseAt && !clientWithoutNeura && (
            <Button
              variant="secondary"
              type="button"
              onClick={handleSendToFranchisee}
              disabled={sendingToFranchisee}
            >
              {sendingToFranchisee && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Enviar a franquiciado
            </Button>
          )}
          {isConsignment && isCompleted && sendedToFranchiseAt && (
            <Button
              variant="secondary"
              type="button"
              onClick={() => {
                setFranchiseProductsPage(1);
                setFranchiseProductsModalOpen(true);
              }}
            >
              Enviado a franquiciado
            </Button>
          )}
          <Button
            type="submit"
            form="sale-form"
            disabled={saving || loading || (!!orderId && !isDirty)}
          >
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {orderId ? "Actualizar Venta" : "Crear Venta"}
          </Button>
        </div>
      </div>

      {/* Mientras llega la venta se ven las Cards en gris, no un spinner que
          tape la página: la cabecera ya es la real. */}
      {loading ? (
        <CreateSaleSkeleton />
      ) : (
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        {/* Main Form - 70% from xl, full width below */}
        <form
          id="sale-form"
          onSubmit={handleSubmit}
          // Enter en un campo de texto no envía el formulario (el navegador lo hace por
          // defecto): la venta se crea solo con el botón. Los campos que usan Enter
          // (buscadores, cantidades) lo reciben antes; textareas y botones no se tocan.
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault();
          }}
          className="min-w-0 space-y-6 xl:flex-1"
        >
          {/* Products Section - First */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  <CardTitle className="text-lg">Productos</CardTitle>
                </div>
                {isVirSituation && !isPhySituation && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setProductsUnlocked((prev) => !prev)}
                  >
                    {productsUnlocked ? "Bloquear" : "Editar"}
                  </Button>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Agregue los artículos a la orden
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className={cn(
                  "flex flex-wrap gap-3 select-none",
                  (isPhySituation || (isVirSituation && !productsUnlocked)) &&
                  "opacity-50 pointer-events-none",
                )}
              >
                {/* Stock Type Selector */}
                <Select
                  value={selectedStockTypeId}
                  onValueChange={handleStockTypeChange}
                >
                  <SelectTrigger className="w-auto min-w-[160px]">
                    <SelectValue placeholder="Tipo inventario" />
                  </SelectTrigger>
                  <SelectContent>
                    {salesData?.stockTypes
                      ?.filter((st) => st.is_active === true)
                      .map((st) => (
                        <SelectItem key={st.id} value={st.id.toString()}>
                          {st.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>

                {/* Product Search */}
                <div className="flex-1 min-w-[12rem]">
                  <ProductVariationSelector
                    selectedVariation={selectedVariation}
                    onSelect={setSelectedVariation}
                    onScan={handleBarcodeScan}
                    stockTypeId={
                      selectedStockTypeId
                        ? parseInt(selectedStockTypeId)
                        : undefined
                    }
                    warehouseId={userWarehouseId || undefined}
                    showStock={true}
                    trigger={
                      <Button
                        type="button"
                        variant="outline"
                        role="combobox"
                        className="w-full justify-start text-muted-foreground font-normal"
                      >
                        <Search className="w-4 h-4 mr-2" />
                        <span className="truncate">
                          {selectedVariation
                            ? `${selectedVariation.productTitle} - ${selectedVariation.terms.map((t) => t.name).join(" / ") || selectedVariation.sku}`
                            : "Buscar por nombre o SKU..."}
                        </span>
                      </Button>
                    }
                  />
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    const result = addProduct();
                    if (!result.added && result.existingIndex !== undefined) {
                      setHighlightedRowIndex(result.existingIndex);
                      setTimeout(() => setHighlightedRowIndex(null), 1500);
                    }
                  }}
                  disabled={!selectedVariation || !selectedStockTypeId}
                >
                  <Plus className="w-4 h-4 mr-2" /> Agregar
                </Button>
              </div>

              {products.length > 0 && (
                <div className="flex flex-row gap-2">
                  <Input
                    placeholder="Buscar productos en la orden"
                    value={productsTableSearchInput}
                    onChange={(e) => setProductsTableSearchInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleProductsTableSearchChange(productsTableSearchInput);
                      }
                    }}
                  />
                  <Button
                    className="flex-shrink-0"
                    size="icon"
                    type="button"
                    onClick={() =>
                      handleProductsTableSearchChange(productsTableSearchInput)
                    }
                  >
                    <Search />
                  </Button>
                </div>
              )}

              {products.length > 0 && (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-20">Imagen</TableHead>
                        <TableHead>Producto</TableHead>
                        <TableHead className="w-20 text-center">
                          Cantidad
                        </TableHead>
                        <TableHead className="w-28 text-center">
                          Precio (S/)
                        </TableHead>
                        <TableHead className="w-40 text-center">
                          <span className="inline-flex items-center justify-center gap-1">
                            Desc. unit.
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  aria-label="Cómo se aplica el descuento"
                                  className="inline-flex select-none text-muted-foreground hover:text-foreground"
                                >
                                  <Info className="w-3.5 h-3.5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipPortal>
                                <TooltipContent
                                  side="top"
                                  align="center"
                                  className="max-w-64 text-center font-normal"
                                >
                                  El descuento es por unidad: se resta a cada producto
                                  de la fila. Ej.: 2 polos que suman S/ 50 con S/ 10 de
                                  descuento dan un Subtotal de S/ 40, y aquí se registra
                                  S/ 5 por unidad. En % se calcula sobre el precio de la
                                  unidad.
                                </TooltipContent>
                              </TooltipPortal>
                            </Tooltip>
                          </span>
                        </TableHead>
                        <TableHead className="w-28 text-right">
                          Subtotal
                        </TableHead>
                        <TableHead className="w-12"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedTableProducts.map(({ product, originalIndex }) => {
                        const index = originalIndex;
                        // T-1158: lo que las reglas le descontaron a la línea (ya está en el precio).
                        const lineRuleSaving =
                          product.fromOrder || product.manualPrice || product.isGift
                            ? undefined
                            : variationRuleSavings.get(product.variationId);
                        return (
                          <TableRow
                            key={index}
                            className={cn(
                              highlightedRowIndex === index &&
                              "animate-highlight-row",
                            )}
                          >
                            {/* Celdas alineadas arriba: los campos, el subtotal y el botón quedan en una
                                misma línea, y los textos de debajo (stock, precios tachados) en otra. */}
                            <TableCell className="align-top">
                              <img
                                src={product.imageUrl ?? placeholderImage}
                                alt={product.productName}
                                className="w-12 h-12 object-cover rounded"
                              />
                            </TableCell>
                            <TableCell className="align-top">
                              <div className="flex flex-col">
                                <span className="font-medium">
                                  {product.productName} (
                                  {product.variationName.replace(
                                    / \/ /g,
                                    " - ",
                                  )}
                                  )
                                </span>
                                <span className="text-sm text-muted-foreground">
                                  {product.stockTypeName}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="align-top">
                              <div className="flex flex-col items-center">
                                {/* Los campos de la tabla aplican el valor al salir del campo:
                                    mientras se escribe no cambia la venta ni corren las reglas. */}
                                <CommitNumberInput
                                  value={product.quantity}
                                  onCommit={(v) => updateProduct(index, "quantity", v)}
                                  integer
                                  minValue={1}
                                  maxValue={product.maxStock}
                                  className="w-16 text-center"
                                  disabled={
                                    isPhySituation ||
                                    (isVirSituation && !productsUnlocked)
                                  }
                                />

                                <span className="text-xs text-muted-foreground mt-1">
                                  Stock: {product.maxStock}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="align-top">
                              <div className="relative flex items-center">
                                <CommitNumberInput
                                  value={product.price}
                                  onCommit={(v) => updateProduct(index, "price", v)}
                                  className={cn(
                                    "w-24 text-center",
                                    product.fromOrder &&
                                    "bg-muted text-muted-foreground cursor-not-allowed pr-7",
                                  )}
                                  disabled={
                                    isPhySituation ||
                                    !!product.fromOrder ||
                                    (isVirSituation && !productsUnlocked)
                                  }
                                />
                                {product.fromOrder && (
                                  <Lock className="absolute right-2 w-3 h-3 text-muted-foreground pointer-events-none" />
                                )}
                              </div>
                              {lineRuleSaving ? (
                                <div className="mt-1 w-24 text-center text-xs text-muted-foreground line-through">
                                  {formatCurrency(product.originalPrice)}
                                </div>
                              ) : null}
                            </TableCell>
                            <TableCell className="align-top">
                              <div className="flex items-center gap-1">
                                {/* S-379: en % se guarda igual en S/ por unidad, calculado sobre el precio. */}
                                <div className="relative flex items-center">
                                <CommitNumberInput
                                  value={
                                    product.discountPercent != null
                                      ? product.discountPercent
                                      : product.discountAmount
                                  }
                                  maxValue={product.discountPercent != null ? 100 : undefined}
                                  readOnly={
                                    isComSituation ||
                                    isPhySituation ||
                                    (isVirSituation && !productsUnlocked)
                                  }
                                  onCommit={(v) =>
                                    updateProduct(
                                      index,
                                      product.discountPercent != null ? "discountPercent" : "discountAmount",
                                      v,
                                    )
                                  }
                                  className={cn(
                                    "w-20 text-center",
                                    (isComSituation ||
                                      isPhySituation ||
                                      (isVirSituation && !productsUnlocked)) &&
                                    "bg-muted text-muted-foreground cursor-not-allowed pr-7",
                                  )}
                                  disabled={
                                    isComSituation ||
                                    isPhySituation ||
                                    (isVirSituation && !productsUnlocked)
                                  }
                                />
                                {(isComSituation ||
                                  isPhySituation ||
                                  (isVirSituation && !productsUnlocked)) && (
                                    <Lock className="absolute right-2 w-3 h-3 text-muted-foreground pointer-events-none" />
                                  )}
                                </div>
                                {!(isComSituation ||
                                  isPhySituation ||
                                  (isVirSituation && !productsUnlocked)) && (
                                    <DiscountUnitToggle
                                      className="h-10"
                                      value={product.discountPercent != null ? "percent" : "amount"}
                                      onChange={(unit) =>
                                        updateProduct(index, "discountPercent", unit === "percent" ? 0 : null)
                                      }
                                    />
                                  )}
                              </div>
                              {product.discountPercent != null && product.discountAmount > 0 ? (
                                <div className="mt-1 w-20 text-center text-xs text-muted-foreground">
                                  = {formatCurrency(product.discountAmount)} c/u
                                </div>
                              ) : null}
                            </TableCell>
                            <TableCell className="text-right align-top">
                              <div className="flex h-10 items-center justify-end font-medium">
                                {formatCurrency(calculateLineSubtotal(product))}
                              </div>
                              {/* T-1158: con promo, el subtotal a precio de lista. */}
                              {lineRuleSaving ? (
                                <div className="mt-1 text-xs text-muted-foreground line-through">
                                  {formatCurrency(product.originalPrice * product.quantity)}
                                </div>
                              ) : null}
                            </TableCell>
                            <TableCell className="align-top select-none">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeProduct(index)}
                                className="text-destructive hover:text-destructive"
                                disabled={
                                  isPhySituation ||
                                  (isVirSituation && !productsUnlocked)
                                }
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {paginatedTableProducts.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={7}
                            className="text-center text-sm text-muted-foreground py-6"
                          >
                            No se encontraron productos en la orden.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                  <PaginationBar
                    pagination={productsTablePagination}
                    onPageChange={handleProductsTablePageChange}
                    onPageSizeChange={handleProductsTableSizeChange}
                  />
                </>
              )}
            </CardContent>
          </Card>

          {/* Sale & Client Info - Second */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5" />
                <CardTitle className="text-lg">
                  Información de la Venta
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent
              className={cn(
                "space-y-4",
                isPhySituation && "opacity-50 pointer-events-none",
              )}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Canal de Venta</Label>
                  <Select
                    value={formData.saleType}
                    onValueChange={(v) => handleInputChange("saleType", v)}
                    disabled={!orderId}
                  >
                    <SelectTrigger
                      className={!orderId ? "bg-muted cursor-not-allowed" : ""}
                    >
                      <SelectValue placeholder="Seleccione" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSaleTypes.map((st) => (
                        <SelectItem key={st.id} value={st.id.toString()}>
                          {st.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label>Tipo Doc.</Label>
                    <Select
                      value={formData.documentType}
                      onValueChange={(v) => {
                        handleInputChange("documentType", v);
                        if (formData.documentNumber) handleSearchClient(v);
                      }}
                      disabled={isAnonymousPurchase}
                    >
                      <SelectTrigger
                        className={isAnonymousPurchase ? "opacity-50" : ""}
                      >
                        <SelectValue placeholder="Seleccione" />
                      </SelectTrigger>
                      <SelectContent>
                        {salesData?.documentTypes.map((dt) => (
                          <SelectItem key={dt.id} value={dt.id.toString()}>
                            {dt.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label>Número</Label>
                    <div className="flex gap-2">
                      <Input
                        value={formData.documentNumber}
                        onChange={(e) =>
                          handleInputChange("documentNumber", e.target.value)
                        }
                        onBlur={() => handleSearchClient()}
                        // Enter busca al cliente: sale del campo y corre la misma búsqueda
                        // que al perder el foco (una sola vez).
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.currentTarget.blur();
                        }}
                        disabled={isAnonymousPurchase}
                        className={isAnonymousPurchase ? "opacity-50" : ""}
                      />

                      {searchingClient && (
                        <Loader2 className="w-5 h-5 animate-spin self-center" />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Lista de Precios</Label>
                    <Input
                      value={selectedPriceListName || "Sin seleccionar"}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                  <div>
                    <Label>Almacén</Label>
                    <Input
                      value={userWarehouseName || "Sin asignar"}
                      disabled
                      className="bg-muted cursor-not-allowed"
                    />
                  </div>
                </div>
                <div>
                  <Label>{isPersonaJuridica ? "Razón Social" : "Nombre"}</Label>
                  <Input
                    value={formData.customerName}
                    onChange={(e) =>
                      handleInputChange("customerName", e.target.value)
                    }
                    disabled={isAnonymousPurchase || clientFound === true}
                    className={
                      isAnonymousPurchase || clientFound === true
                        ? "bg-muted"
                        : ""
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Lado izquierdo: Vendedor y Fecha */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Vendedor</Label>
                    <Input
                      value={formData.vendorName}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                  <div>
                    <Label htmlFor="sale-date">Fecha</Label>
                    <DateField
                      id="sale-date"
                      value={formData.saleDate || null}
                      onChange={(value) =>
                        handleInputChange("saleDate", value ?? "")
                      }
                    />
                  </div>
                </div>

                {/* Lado derecho: Apellidos (solo para persona natural) */}
                {!isPersonaJuridica && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>Apellido Paterno</Label>
                      <Input
                        value={formData.customerLastname}
                        onChange={(e) =>
                          handleInputChange("customerLastname", e.target.value)
                        }
                        disabled={isAnonymousPurchase || clientFound === true}
                        className={
                          isAnonymousPurchase || clientFound === true
                            ? "bg-muted"
                            : ""
                        }
                      />
                    </div>
                    <div>
                      <Label>Apellido Materno</Label>
                      <Input
                        value={formData.customerLastname2}
                        onChange={(e) =>
                          handleInputChange("customerLastname2", e.target.value)
                        }
                        disabled={isAnonymousPurchase || clientFound === true}
                        className={
                          isAnonymousPurchase || clientFound === true
                            ? "bg-muted"
                            : ""
                        }
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Email y Celular */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    placeholder="Opcional"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                  />
                </div>
                <div>
                  <Label>Celular</Label>
                  <div className="flex flex-row gap-2">
                    <Input
                      type="tel"
                      placeholder="Opcional"
                      value={formData.phone}
                      onChange={(e) =>
                        handleInputChange("phone", e.target.value)
                      }
                    />
                    <WhatsAppSendButton
                      phone={formData.phone}
                      orderId={createdOrderId}
                      customerName={formData.customerName}
                    />
                  </div>
                </div>
              </div>

              {/* WhatsApp */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>WhatsApp</Label>
                  <div className="flex flex-row gap-2">
                    <Input
                      type="tel"
                      placeholder="Opcional"
                      value={formData.phoneWhatsapp}
                      onChange={(e) =>
                        handleInputChange("phoneWhatsapp", e.target.value)
                      }
                    />
                    <WhatsAppSendButton
                      phone={formData.phoneWhatsapp}
                      orderId={createdOrderId}
                      customerName={formData.customerName}
                    />
                  </div>
                </div>
              </div>

              {/* Promoción Aplicada */}
              {/* <div className="grid grid-cols-2 gap-2">
                
                <div>
                  <Label>Promoción Aplicada</Label>
                  <Input
                    value={
                      savedPriceRules ||
                      (appliedRules.length > 0
                        ? appliedRules.map((r) => r.rule_name).join(" - ")
                        : "—")
                    }
                    disabled
                    className="bg-muted"
                  />
                </div>
              </div> */}

              <div className="flex items-center space-x-4 pt-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="withShipping"
                    checked={formData.withShipping}
                    onCheckedChange={(checked) =>
                      handleInputChange("withShipping", checked as boolean)
                    }
                  />

                  <Label
                    htmlFor="withShipping"
                    className="cursor-pointer font-medium"
                  >
                    Requiere Envío
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="anonymousPurchase"
                    checked={isAnonymousPurchase}
                    onCheckedChange={(checked) =>
                      handleAnonymousToggle(checked as boolean)
                    }
                  />

                  <Label
                    htmlFor="anonymousPurchase"
                    className="cursor-pointer font-medium"
                  >
                    Compra anónima
                  </Label>
                </div>
                {!isAnonymousPurchase &&
                  clientFound === true &&
                  clientHasTenantReference && (
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="consignmentPurchase"
                        checked={isConsignment}
                        onCheckedChange={(checked) =>
                          handleConsignmentToggle(checked as boolean)
                        }
                      />
                      <Label
                        htmlFor="consignmentPurchase"
                        className="cursor-pointer font-medium"
                      >
                        Compra en consignación
                      </Label>
                    </div>
                  )}
              </div>
            </CardContent>
          </Card>

          {/* Shipping Address - Conditional */}
          {(formData.withShipping || orderId) && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Truck className="w-5 h-5" />
                  <CardTitle className="text-lg">Dirección de Envío</CardTitle>
                </div>
              </CardHeader>
              <CardContent
                className={cn(
                  "space-y-4",
                  (isPhySituation || !formData.withShipping) &&
                    "opacity-50 pointer-events-none",
                )}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Método de Envío</Label>
                    {courierMethodName ? (
                      <div className="text-sm p-2 border rounded-md bg-muted/50">
                        {courierMethodName}{" "}
                        <span className="text-muted-foreground">· courier</span>
                      </div>
                    ) : availableShippingCosts.length > 0 ? (
                      <Select
                        value={formData.shippingMethod}
                        onValueChange={(v) =>
                          handleInputChange("shippingMethod", v)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccione método de envío" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableShippingCosts.map((sc) => (
                            <SelectItem key={sc.id} value={sc.id.toString()}>
                              {sc.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : formData.shippingMethod ? (
                      <div className="text-sm p-2 border rounded-md bg-muted/50">
                        {allShippingCosts.find(
                          (sc) => sc.id.toString() === formData.shippingMethod,
                        )?.name ?? formData.shippingMethod}
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground p-2 border rounded-md bg-muted/50">
                        Elige ubicación para ver envíos.
                      </div>
                    )}
                  </div>
                  <div>
                    <Label>Costo de envío</Label>
                    <Input
                      type="number"
                      value={formData.shippingCost}
                      onChange={(e) =>
                        handleInputChange("shippingCost", e.target.value)
                      }
                      placeholder="0"
                      className="w-full text-right"
                      disabled={!formData.shippingMethod && !courierMethodName}
                    />
                    {/* T-1158: si una regla bajó el envío, el costo del método tachado. */}
                    {shippingCostBeforeRule != null && (
                      <div className="mt-1 text-right text-xs text-muted-foreground line-through">
                        {formatCurrency(shippingCostBeforeRule)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Fila 1: País y Departamento */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>País</Label>
                    <Select
                      value={formData.countryId}
                      onValueChange={(v) => handleInputChange("countryId", v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccione" />
                      </SelectTrigger>
                      <SelectContent>
                        {salesData?.countries.map((c) => (
                          <SelectItem key={c.id} value={c.id.toString()}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Departamento</Label>
                    <Select
                      value={formData.stateId}
                      onValueChange={(v) => handleInputChange("stateId", v)}
                      disabled={!formData.countryId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccione" />
                      </SelectTrigger>
                      <SelectContent>
                        {filteredStates.map((s) => (
                          <SelectItem key={s.id} value={s.id.toString()}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Fila 2: Provincia y Distrito */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Provincia</Label>
                    <Select
                      value={formData.cityId}
                      onValueChange={(v) => handleInputChange("cityId", v)}
                      disabled={!formData.stateId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccione" />
                      </SelectTrigger>
                      <SelectContent>
                        {filteredCities.map((c) => (
                          <SelectItem key={c.id} value={c.id.toString()}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Distrito</Label>
                    <Select
                      value={formData.neighborhoodId}
                      onValueChange={(v) =>
                        handleInputChange("neighborhoodId", v)
                      }
                      disabled={!formData.cityId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccione" />
                      </SelectTrigger>
                      <SelectContent>
                        {filteredNeighborhoods.map((n) => (
                          <SelectItem key={n.id} value={n.id.toString()}>
                            {n.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Fila 3: Dirección y Referencia */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Dirección</Label>
                    <Input
                      value={formData.address}
                      onChange={(e) =>
                        handleInputChange("address", e.target.value)
                      }
                      placeholder="Calle, número..."
                    />
                  </div>
                  <div>
                    <Label>
                      Referencia{" "}
                      <span className="text-muted-foreground text-xs">
                        (opcional)
                      </span>
                    </Label>
                    <Input
                      value={formData.addressReference}
                      onChange={(e) =>
                        handleInputChange("addressReference", e.target.value)
                      }
                      placeholder="Cerca de, frente a..."
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Persona que Recibe</Label>
                    <Input
                      value={formData.receptionPerson}
                      onChange={(e) =>
                        handleInputChange("receptionPerson", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <Label>Teléfono de Contacto</Label>
                    <Input
                      value={formData.receptionPhone}
                      onChange={(e) =>
                        handleInputChange("receptionPhone", e.target.value)
                      }
                    />
                  </div>
                </div>
              </CardContent>

              {/* Envío con courier (Olva / Shalom): fuera del bloqueo de arriba
                  para poder seguir el estado cuando el pedido ya salió. */}
              <CardContent className="pt-0 space-y-4">
                {createdOrderId && (
                  <CashOnDeliverySection
                    cod={cod}
                    onChange={saveCod}
                    balance={pendingBalance}
                    disabled={isPhySituation || !formData.withShipping}
                  />
                )}
                {createdOrderId ? (
                  <CourierShippingSection
                    cashOnDelivery={{ enabled: codActive, balance: pendingBalance }}
                    locked={isPhySituation || !formData.withShipping}
                    orderId={createdOrderId}
                    destination={{
                      stateName: filteredStates.find(
                        (s) => s.id.toString() === formData.stateId,
                      )?.name,
                      cityName: filteredCities.find(
                        (c) => c.id.toString() === formData.cityId,
                      )?.name,
                      neighborhoodName: filteredNeighborhoods.find(
                        (n) => n.id.toString() === formData.neighborhoodId,
                      )?.name,
                      address: formData.address || undefined,
                      reference: formData.addressReference || undefined,
                      countryId: Number(formData.countryId) || undefined,
                      stateId: Number(formData.stateId) || undefined,
                      cityId: Number(formData.cityId) || undefined,
                      neighborhoodId: Number(formData.neighborhoodId) || undefined,
                    }}
                    currentShippingCost={Number(formData.shippingCost) || 0}
                    currentMethodName={
                      availableShippingCosts.find(
                        (s) => s.id.toString() === formData.shippingMethod,
                      )?.name
                    }
                    onUseCourierPrice={(cost) =>
                      handleInputChange("shippingCost", cost.toFixed(2))
                    }
                    onSaveSale={async () => (await requestSaveInPlace()) != null}
                  />
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 select-none">
                    <p className="text-xs text-muted-foreground">
                      El envío con Olva o Shalom se calcula sobre la venta creada.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={saving || !formData.withShipping}
                      onClick={() => requestSaveInPlace()}
                    >
                      {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Crear venta y calcular envío
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </form>

        {/* Sidebar - 30% from xl, below the form on smaller screens */}
        <aside className="min-w-0 space-y-4 xl:w-[30%] xl:flex-shrink-0 xl:sticky xl:top-6">
          {/* Order Status */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Estado del Pedido</CardTitle>
            </CardHeader>
            <CardContent className="pb-2">
              <div className="mb-2">
                <SalePaymentStatusBadge
                  status={
                    orderId && orderRefunded
                      ? "refunded"
                      : getSalePaymentStatus(payments, total)
                  }
                />
              </div>
              <Select value={orderSituation} onValueChange={handleSituationChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar estado" />
                </SelectTrigger>
                <SelectContent>
                  {filteredSituations.map((s) => (
                    <SelectItem key={s.id} value={s.id.toString()}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
            <CardFooter>
              {createdOrderId && (
                <div className="flex flex-wrap gap-3 select-none">
                  <em
                    className="italic text-sm underline cursor-pointer"
                    onClick={() => setHistoryModalOpen(true)}
                  >
                    historial
                  </em>
                  <em
                    className="italic text-sm underline cursor-pointer"
                    onClick={() => setInvoicesModalOpen(true)}
                  >
                    comprobantes
                  </em>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors"
                    title="Generar etiqueta de envío"
                    onClick={() => {
                      const cityObj = filteredCities.find(
                        (c) => c.id.toString() === formData.cityId,
                      );
                      const stateObj = filteredStates.find(
                        (s) => s.id.toString() === formData.stateId,
                      );
                      const neighObj = filteredNeighborhoods.find(
                        (n) => n.id.toString() === formData.neighborhoodId,
                      );
                      generateDeliveryLabel({
                        customerName: formData.customerName,
                        customerLastname: formData.customerLastname,
                        customerLastname2: formData.customerLastname2,
                        documentNumber: formData.documentNumber,
                        address: formData.address,
                        addressReference: formData.addressReference,
                        receptionPerson: formData.receptionPerson,
                        receptionPhone: formData.receptionPhone,
                        phone: formData.phone,
                        cityName: cityObj?.name,
                        stateName: stateObj?.name,
                        neighborhoodName: neighObj?.name,
                        senderAddress: userBranchAddress,
                        paymentNotice: paymentNotice(cod, pendingBalance),
                        freightNotice: freightNotice(courierShipment),
                      });
                    }}
                  >
                    <Truck className="w-4 h-4" />
                  </button>
                  <em
                    className="italic text-sm underline cursor-pointer"
                    onClick={async () => {
                      const countryObj = salesData?.countries.find(
                        (c) => c.id.toString() === formData.countryId,
                      );
                      const stateObj = filteredStates.find(
                        (s) => s.id.toString() === formData.stateId,
                      );
                      const cityObj = filteredCities.find(
                        (c) => c.id.toString() === formData.cityId,
                      );
                      const neighObj = filteredNeighborhoods.find(
                        (n) => n.id.toString() === formData.neighborhoodId,
                      );
                      const shippingObj = availableShippingCosts.find(
                        (s) => s.id.toString() === formData.shippingMethod,
                      );
                      await generateRemisionGuide({
                        customerName: formData.customerName,
                        customerLastname: formData.customerLastname,
                        customerLastname2: formData.customerLastname2,
                        documentType: formData.documentType,
                        documentNumber: formData.documentNumber,
                        address: formData.address,
                        countryName: countryObj?.name,
                        stateName: stateObj?.name,
                        cityName: cityObj?.name,
                        neighborhoodName: neighObj?.name,
                        shippingMethodName: courierMethodName ?? shippingObj?.name,
                        saleDate: formData.saleDate,
                        orderId: createdOrderId ?? undefined,
                        direccionPartida: userBranchAddress,
                        items: products.map((p) => ({
                          sku: p.sku,
                          productName: p.productName,
                          variationName: p.variationName,
                          quantity: p.quantity,
                        })),
                      });
                    }}
                  >
                    guía
                  </em>
                  <em
                    className="italic text-sm underline cursor-pointer"
                    onClick={() => {
                      generateSaleExcel({
                        orderId: createdOrderId ?? undefined,
                        saleDate: formData.saleDate,
                        customerName: formData.customerName,
                        customerLastname: formData.customerLastname,
                        customerLastname2: formData.customerLastname2,
                        documentNumber: formData.documentNumber,
                        items: products.map((p) => ({
                          sku: p.sku,
                          productName: p.productName,
                          variationName: p.variationName,
                          quantity: p.quantity,
                          price: p.price,
                        })),
                      });
                    }}
                  >
                    excel
                  </em>
                </div>
              )}
            </CardFooter>
          </Card>

          {/* Summary & Payment */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5" />
                <CardTitle className="text-lg">Resumen</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>

                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Descuento Manual</span>
                  <span>{formatCurrency(orderDiscounts.reduce((acc, d) => acc + d.amount, 0))}</span>
                </div>

                {/* Custom order discounts */}
                {orderDiscounts.map((d) => (
                  <div
                    key={d.id}
                    className="flex justify-between text-sm items-center"
                  >
                    <span className="text-muted-foreground text-xs truncate max-w-[160px]" title={d.name}>
                      {d.name}
                      {d.percent != null && ` (${formatPercent(d.percent)})`}
                    </span>
                    <div className="flex items-center gap-1">
                      <span
                        className={cn(
                          "text-xs",
                          d.amount >= 0
                            ? "text-success"
                            : "text-destructive",
                        )}
                      >
                        {d.amount >= 0 ? "+" : "-"}
                        {formatCurrency(Math.abs(d.amount))}
                      </span>
                      {!isPhySituation && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5"
                          onClick={() => removeOrderDiscount(d.id!)}
                        >
                          <X className="w-3 h-3 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}

                {/* Cupón (T-340): solo en ventas nuevas */}
                {!orderId && (
                  <CouponInput
                    appliedCode={couponCode}
                    error={couponError}
                    onApply={applyCoupon}
                    onRemove={removeCoupon}
                    onClearError={clearCouponError}
                  />
                )}

                {/* Add discount button/form */}
                {!isPhySituation &&
                  (showAddDiscount ? (
                    <div className="space-y-2 p-2 border rounded-md bg-muted/30">
                      <Input
                        placeholder="Nombre del descuento"
                        value={newDiscountName}
                        onChange={(e) => setNewDiscountName(e.target.value)}
                        className="h-7 text-xs"
                      />
                      <div className="flex gap-2">
                        <Tooltip
                          open={signTooltipOpen}
                          onOpenChange={setSignTooltipOpen}
                        >
                          <TooltipTrigger asChild>
                            <Toggle
                              variant="outline"
                              pressed={newDiscountSign === "positive"}
                              onPressedChange={(pressed) =>
                                setNewDiscountSign(
                                  pressed ? "positive" : "negative",
                                )
                              }
                              aria-label={
                                newDiscountSign === "positive"
                                  ? "Positivo: suma al total"
                                  : "Negativo: resta del total"
                              }
                              className="h-7 w-7 shrink-0 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                            >
                              {newDiscountSign === "positive" ? (
                                <Plus className="w-3.5 h-3.5" />
                              ) : (
                                <Minus className="w-3.5 h-3.5" />
                              )}
                            </Toggle>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            {newDiscountSign === "positive"
                              ? "Positivo: suma al total. Click para cambiar el símbolo"
                              : "Negativo: resta del total. Click para cambiar el símbolo"}
                          </TooltipContent>
                        </Tooltip>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max={newDiscountUnit === "percent" ? 100 : undefined}
                          placeholder={newDiscountUnit === "percent" ? "% del subtotal" : "Monto"}
                          value={newDiscountAmount}
                          onChange={(e) => setNewDiscountAmount(e.target.value)}
                          className="h-7 text-xs flex-1"
                        />
                        <DiscountUnitToggle
                          value={newDiscountUnit}
                          onChange={setNewDiscountUnit}
                          className="h-7"
                        />
                      </div>
                      {/* Acciones en su propia fila: así el monto conserva su ancho. */}
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => {
                            const amt = parseFloat(newDiscountAmount);
                            if (
                              !newDiscountName.trim() ||
                              isNaN(amt) ||
                              amt === 0
                            )
                              return;
                            const sign = newDiscountSign === "negative" ? -1 : 1;
                            if (newDiscountUnit === "percent") {
                              // El monto se calcula sobre el subtotal, y se recalcula si cambia.
                              const pct = clampPercent(Math.abs(amt));
                              if (pct === 0) return;
                              addOrderDiscount(newDiscountName.trim(), 0, sign * pct);
                            } else {
                              addOrderDiscount(newDiscountName.trim(), sign * Math.abs(amt));
                            }
                            setNewDiscountName("");
                            setNewDiscountAmount("");
                            setNewDiscountSign("negative");
                            setNewDiscountUnit("amount");
                            setShowAddDiscount(false);
                          }}
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Añadir
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => {
                            setNewDiscountSign("negative");
                            setNewDiscountUnit("amount");
                            setShowAddDiscount(false);
                          }}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="select-none font-medium text-xs hover:underline flex items-center gap-1"
                      onClick={() => {
                        setShowAddDiscount(true);
                        setSignTooltipOpen(true);
                      }}
                    >
                      <Plus className="w-3 h-3" />
                      Añadir descuento
                    </button>
                  ))}

                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Descuento regla de precios</span>
                  {/* T-1158: suma también lo que las reglas ya descontaron dentro de los
                      precios y del envío; eso no se vuelve a restar del total. */}
                  <span>
                    {formatCurrency(
                      savedPriceRules.reduce((sum, r) => sum + r.discount_amount, 0) - includedRuleSavings,
                    )}
                  </span>
                </div>

                {savedPriceRules.length > 0 && (
                  <div className="flex flex-col gap-1">
                    {savedPriceRules.map((r, i) => {
                      // Monto 0 = el descuento ya viene aplicado al precio de cada línea (o al
                      // envío). Si es de esta sesión, se lista cada vez que se aplicó (T-1158);
                      // las ya guardadas no traen ese detalle.
                      const applications =
                        r.id == null && r.discount_amount === 0
                          ? (ruleApplications.get(ruleSavingKey(r.name)) ?? [])
                          : [];
                      const includedIn =
                        applications.some((a) => a.kind === "shipping") || r.name === shippingRuleName(shippingRule)
                          ? "Inc. en envío"
                          : "Inc. en productos";
                      return (
                        // Las reglas que el motor acaba de aplicar aún no tienen id (se les asigna
                        // al guardar), así que la key cae al código+nombre+posición.
                        <div key={r.id ?? `${r.code}-${r.name}-${i}`} className="flex flex-col text-xs text-muted-foreground">
                          <div className="flex justify-between gap-2">
                            <span>{r.name}</span>
                            {
                              // Los de subtotal son negativos y sí cambian el total: se muestran tal cual.
                              r.discount_amount !== 0 ? (
                                <span className="shrink-0">{formatCurrency(r.discount_amount)}</span>
                              ) : (
                                <span className="shrink-0">{includedIn}</span>
                              )
                            }
                          </div>
                          {applications.length > 0 && (
                            <ul className="ml-1 mt-0.5 flex flex-col gap-0.5 border-l pl-2">
                              {applications.map((a, j) => (
                                <li key={j} className="flex justify-between gap-2">
                                  <span>{ruleApplicationLabel(a)}</span>
                                  <span className="shrink-0">{formatCurrency(-a.discount_amount)}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Applied price rules messages */}
                {appliedRules.length > 0 && (
                  <div className="flex flex-col gap-1">
                    {appliedRules.map((rule, i) => (
                      <div key={i} className="text-xs text-success">
                        {hasHtmlTags(rule.message) ? (
                          <span dangerouslySetInnerHTML={{ __html: rule.message }} />
                        ) : (
                          rule.message
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Total discount summary */}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Descuento Total</span>
                  <span
                    className={cn(
                      "font-medium",
                      discountAmount > 0
                        ? "text-primary"
                        : discountAmount < 0
                          ? "text-destructive"
                          : "text-muted-foreground",
                    )}
                  >
                    {discountAmount > 0 ? "+" : discountAmount < 0 ? "-" : ""}
                    {formatCurrency(Math.abs(discountAmount))}
                  </span>
                </div>
                <div className="flex justify-between text-sm items-center">
                  <span className="text-muted-foreground">Costo de Envío</span>
                  {formData.shippingCost || 0}
                </div>
                <Separator />
                <div className="flex justify-between font-semibold text-lg">
                  <span>Total</span>
                  <span>{formatCurrency(total)}</span>
                </div>
                {changeAmount > 0 && (
                  <div className="flex justify-between font-medium mt-2">
                    <span>Vuelto</span>
                    <span>{formatCurrency(changeAmount)}</span>
                  </div>
                )}
              </div>

              <Separator />

              {/* Lista de pagos agregados */}
              {payments.filter((p) => p.paymentMethodId).length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">
                    Pagos Registrados
                  </Label>
                  {payments
                    .filter((p) => p.paymentMethodId)
                    .map((p) => {
                      const method = allPaymentMethods.find(
                        (pm) => pm.id.toString() === p.paymentMethodId,
                      );
                      const isCompleted = p.completed === true;
                      return (
                        <div
                          key={p.id}
                          className={cn(
                            "flex items-center justify-between p-2 rounded-md ring-1",
                            isCompleted
                              ? "bg-success/10 ring-success"
                              : "bg-destructive/10 ring-destructive",
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <CreditCard
                              className={cn(
                                "w-4 h-4",
                                isCompleted
                                  ? "text-success"
                                  : "text-destructive",
                              )}
                            />
                            <span
                              className={cn(
                                "text-sm",
                                isCompleted
                                  ? "text-success"
                                  : "text-destructive",
                              )}
                            >
                              {method?.name || "Método"}
                            </span>
                            <span
                              className={cn(
                                "text-sm font-medium",
                                isCompleted
                                  ? "text-success"
                                  : "text-destructive",
                              )}
                            >
                              {formatCurrency(parseFloat(p.amount) || 0)}
                            </span>
                            {[
                              ...(p.voucherUrls ?? []),
                              ...(p.voucherPreviews ?? []),
                            ].length > 0 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => {
                                  setSelectedVoucherPreview([
                                    ...(p.voucherUrls ?? []),
                                    ...(p.voucherPreviews ?? []),
                                  ]);
                                  setSelectedVoucherCompleted(
                                    p.completed === true,
                                  );
                                  setSelectedVoucherPaymentId(
                                    p.dbId?.toString() ?? null,
                                  );
                                  setVoucherModalOpen(true);
                                }}
                                title="Ver comprobantes"
                              >
                                <Paperclip
                                  className={cn(
                                    "w-3 h-3",
                                    isCompleted
                                      ? "text-success"
                                      : "text-destructive",
                                  )}
                                />
                              </Button>
                            )}
                          </div>
                          {!orderId && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => removePayment(p.id)}
                            >
                              <Trash2 className="w-3 h-3 text-destructive" />
                            </Button>
                          )}
                          {orderId &&
                            p.dbId &&
                            (p.voucherUrls?.length ?? 0) +
                              (p.voucherFiles?.length ?? 0) <
                              3 && (
                              <div className="flex items-center gap-1">
                                {(p.voucherFiles?.length ?? 0) > 0 && (
                                  <Badge
                                    variant="destructive"
                                    className="h-5 px-1"
                                  >
                                    <ImageIcon className="size-3" />
                                  </Badge>
                                )}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => {
                                    setSelectedExistingPaymentId(p.id);
                                    existingPaymentVoucherInputRef.current?.click();
                                  }}
                                  title="Subir comprobante"
                                >
                                  <Upload className="w-3 h-3" />
                                </Button>
                              </div>
                            )}
                        </div>
                      );
                    })}
                </div>
              )}

              {/* Las devoluciones de dinero se listan en "Pagos de Retorno" */}

              <input
                ref={existingPaymentVoucherInputRef}
                type="file"
                className="hidden"
                accept="image/*,.pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && selectedExistingPaymentId) {
                    handleExistingPaymentVoucherSelect(
                      selectedExistingPaymentId,
                      file,
                    );
                    toast({
                      description: "Actualizar la orden para guardar comprobante",
                      variant: "info",
                    });
                  }
                  e.target.value = "";
                }}
              />

              {/* Formulario para agregar nuevo pago — nunca se bloquea: un pago
                  puede registrarse en cualquier situación de la orden. */}
              <div className="space-y-3 p-3 border rounded-md bg-muted/30">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Método de Pago</Label>
                    <Select
                      value={currentPayment.paymentMethodId}
                      onValueChange={(v) =>
                        handlePaymentChange("paymentMethodId", v)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccione" />
                      </SelectTrigger>
                      <SelectContent>
                        {filteredPaymentMethods.map((pm) => (
                          <SelectItem key={pm.id} value={pm.id.toString()}>
                            {pm.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Monto</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={currentPayment.amount}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "" || parseFloat(val) >= 0) {
                          handlePaymentChange("amount", val);
                        }
                      }}
                      placeholder={Math.max(0, total - totalPaid).toFixed(2)}
                    />
                  </div>
                </div>

                {/* Business Account Select - shown when payment method has business_account_id = 0 */}
                {needsBusinessAccountSelect && (
                  <div>
                    <Label>Cuenta de destino</Label>
                    <Select
                      value={currentPayment.businessAccountId || ""}
                      onValueChange={(v) =>
                        handlePaymentChange("businessAccountId" as any, v)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccione cuenta" />
                      </SelectTrigger>
                      <SelectContent>
                        {businessAccounts?.map((ba) => (
                          <SelectItem key={ba.id} value={ba.id.toString()}>
                            {ba.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Voucher previews (hasta 3) */}
                {[
                  ...(currentPayment.voucherUrls ?? []),
                  ...(currentPayment.voucherPreviews ?? []),
                ].length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {[
                      ...(currentPayment.voucherUrls ?? []),
                      ...(currentPayment.voucherPreviews ?? []),
                    ].map((src, idx) => (
                      <div
                        key={idx}
                        className="relative flex items-center gap-1 p-1 bg-muted/50 rounded-md"
                      >
                        <img
                          src={src}
                          alt={`Comprobante ${idx + 1}`}
                          className="h-12 w-12 object-cover rounded"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => removeVoucher(idx)}
                        >
                          <X className="w-3 h-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 select-none">
                  <input
                    type="file"
                    ref={voucherFileInputRef}
                    className="hidden"
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleVoucherSelect(file);
                      }
                      e.target.value = "";
                    }}
                  />

                  {(() => {
                    const count =
                      (currentPayment.voucherUrls?.length ?? 0) +
                      (currentPayment.voucherPreviews?.length ?? 0);
                    return (
                      <Button
                        type="button"
                        variant={count > 0 ? "default" : "outline"}
                        size="sm"
                        className="w-full"
                        disabled={count >= 3}
                        onClick={() => voucherFileInputRef.current?.click()}
                      >
                        <Upload className="w-4 h-4 mr-0.5" />
                        {count > 0 ? `Comprobante (${count}/3)` : "Comprobante"}
                      </Button>
                    );
                  })()}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={addPayment}
                  >
                    <Plus className="w-4 h-4 mr-0.5" />
                    Agregar
                  </Button>
                </div>
              </div>

              {/* Sección de Vuelto - aparece cuando el pago supera el total */}
              {changeAmount > 0 && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <Label className="text-sm font-medium">
                      Vuelto — {formatCurrency(changeAmount)}
                    </Label>

                    {/* Lista de vueltos registrados */}
                    {changeEntries.filter((e) => e.paymentMethodId).length >
                      0 && (
                        <div className="space-y-2">
                          {changeEntries
                            .filter((e) => e.paymentMethodId)
                            .map((e) => {
                              const method = allPaymentMethods.find(
                                (pm) => pm.id.toString() === e.paymentMethodId,
                              );
                              return (
                                <div
                                  key={e.id}
                                  className="flex items-center justify-between p-2 bg-muted/50 rounded-md"
                                >
                                  <div className="flex items-center gap-2">
                                    <CreditCard className="w-4 h-4 text-muted-foreground" />
                                    <span className="text-sm">
                                      {method?.name || "Método"}
                                    </span>
                                    <span className="text-sm font-medium">
                                      {formatCurrency(parseFloat(e.amount) || 0)}
                                    </span>
                                    {[
                                      ...(e.voucherUrls ?? []),
                                      ...(e.voucherPreviews ?? []),
                                    ].length > 0 && (
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6"
                                        onClick={() => {
                                          setSelectedVoucherPreview([
                                            ...(e.voucherUrls ?? []),
                                            ...(e.voucherPreviews ?? []),
                                          ]);
                                          setSelectedVoucherCompleted(
                                            e.completed === true,
                                          );
                                          setSelectedVoucherPaymentId(e.id);
                                          setVoucherModalOpen(true);
                                        }}
                                        title="Ver comprobantes"
                                      >
                                        <Paperclip className="w-3 h-3" />
                                      </Button>
                                    )}
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6"
                                    onClick={() => removeChangeEntry(e.id)}
                                  >
                                    <Trash2 className="w-3 h-3 text-destructive" />
                                  </Button>
                                </div>
                              );
                            })}
                        </div>
                      )}

                    {/* Formulario para agregar vuelto */}
                    {(() => {
                      const existingChangeTotal = changeEntries.reduce(
                        (acc, e) => acc + (parseFloat(e.amount) || 0),
                        0,
                      );
                      const remainingChange =
                        changeAmount - existingChangeTotal;
                      if (remainingChange <= 0) return null;
                      return (
                        <div className="space-y-3 p-3 border rounded-md bg-muted/30">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <Label>Método de Pago</Label>
                              <Select
                                value={currentChangeEntry.paymentMethodId}
                                onValueChange={(v) =>
                                  handleChangeEntryChange("paymentMethodId", v)
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Seleccione" />
                                </SelectTrigger>
                                <SelectContent>
                                  {filteredPaymentMethods.map((pm) => (
                                    <SelectItem
                                      key={pm.id}
                                      value={pm.id.toString()}
                                    >
                                      {pm.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label>Monto</Label>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={currentChangeEntry.amount}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === "" || parseFloat(val) >= 0) {
                                    handleChangeEntryChange("amount", val);
                                  }
                                }}
                                placeholder={remainingChange.toFixed(2)}
                              />
                            </div>
                          </div>

                          {needsChangeBusinessAccountSelect && (
                            <div>
                              <Label>Cuenta de origen</Label>
                              <Select
                                value={
                                  currentChangeEntry.businessAccountId || ""
                                }
                                onValueChange={(v) =>
                                  handleChangeEntryChange(
                                    "businessAccountId" as any,
                                    v,
                                  )
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Seleccione cuenta" />
                                </SelectTrigger>
                                <SelectContent>
                                  {businessAccounts?.map((ba) => (
                                    <SelectItem
                                      key={ba.id}
                                      value={ba.id.toString()}
                                    >
                                      {ba.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          )}

                          {[
                            ...(currentChangeEntry.voucherUrls ?? []),
                            ...(currentChangeEntry.voucherPreviews ?? []),
                          ].length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {[
                                ...(currentChangeEntry.voucherUrls ?? []),
                                ...(currentChangeEntry.voucherPreviews ?? []),
                              ].map((src, idx) => (
                                <div
                                  key={idx}
                                  className="relative flex items-center gap-1 p-1 bg-muted/50 rounded-md"
                                >
                                  <img
                                    src={src}
                                    alt={`Comprobante ${idx + 1}`}
                                    className="h-12 w-12 object-cover rounded"
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6"
                                    onClick={() => removeChangeVoucher(idx)}
                                  >
                                    <X className="w-3 h-3 text-destructive" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-2 select-none">
                            <input
                              type="file"
                              ref={changeVoucherFileInputRef}
                              className="hidden"
                              accept="image/*,.pdf"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleChangeVoucherSelect(file);
                                e.target.value = "";
                              }}
                            />

                            {(() => {
                              const count =
                                (currentChangeEntry.voucherUrls?.length ?? 0) +
                                (currentChangeEntry.voucherPreviews?.length ?? 0);
                              return (
                                <Button
                                  type="button"
                                  variant={count > 0 ? "default" : "outline"}
                                  size="sm"
                                  className="w-full"
                                  disabled={count >= 3}
                                  onClick={() =>
                                    changeVoucherFileInputRef.current?.click()
                                  }
                                >
                                  <Upload className="w-4 h-4 mr-0.5" />
                                  {count > 0
                                    ? `Comprobante (${count}/3)`
                                    : "Comprobante"}
                                </Button>
                              );
                            })()}
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              className="w-full"
                              onClick={addChangeEntry}
                            >
                              <Plus className="w-4 h-4 mr-0.5" />
                              Agregar
                            </Button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </>
              )}
              {/* Return payments - read only */}
              {(() => {
                const returnPayments = orderReturns.flatMap((r) =>
                  r.payments.map((p) => ({ ...p, returnId: r.id })),
                );
                if (returnPayments.length === 0) return null;
                return (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-orange-600 dark:text-orange-400">
                        Pagos de Retorno
                      </Label>
                      {returnPayments.map((p) => (
                        <div
                          key={`return-payment-${p.id}`}
                          className="flex items-center justify-between p-2 bg-orange-50 dark:bg-orange-900/20 rounded-md"
                        >
                          <div className="flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                            <span className="text-sm">
                              {p.payment_method_name}
                            </span>
                            <span className="text-sm font-medium">
                              {formatCurrency(p.amount)}
                            </span>
                          </div>
                          {(Array.isArray(p.voucher_url)
                            ? p.voucher_url.length > 0
                            : !!p.voucher_url) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => {
                                setSelectedVoucherPreview(
                                  Array.isArray(p.voucher_url)
                                    ? p.voucher_url
                                    : [p.voucher_url as string],
                                );
                                setVoucherModalOpen(true);
                              }}
                              title="Ver comprobantes"
                            >
                              <Paperclip className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()}
            </CardContent>
          </Card>

          {/* Notes Card - Chat Style */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                <CardTitle className="text-lg">Notas del Pedido</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Notes list - Chat style */}
              <ScrollArea className="h-[200px] pr-2">
                {notes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-8">
                    <MessageSquare className="w-8 h-8 mb-2 opacity-50" />
                    <p className="text-sm">No hay notas aún</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {notes.map((note) => (
                      <div
                        key={note.id}
                        className="bg-muted/50 p-3 rounded-lg relative group"
                      >
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeNote(note.id)}
                        >
                          <X className="w-3 h-3 text-destructive" />
                        </Button>
                        {note.message && (
                          <p className="text-sm pr-6">{note.message}</p>
                        )}
                        {note.imagePreview && (
                          <div className="mt-2">
                            <img
                              src={note.imagePreview}
                              alt="Imagen adjunta"
                              className="max-w-full max-h-32 rounded-md object-cover"
                            />
                          </div>
                        )}
                        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                          <span className="font-medium">{note.userName}</span>
                          <span>{formatNoteDate(note.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>

              {/* Image preview before sending */}
              {noteImagePreview && (
                <div className="relative inline-block">
                  <img
                    src={noteImagePreview}
                    alt="Preview"
                    className="max-h-16 rounded-md object-cover"
                  />

                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 h-5 w-5"
                    onClick={removeNoteImage}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              )}

              {/* Input area */}
              <div className="flex gap-2 pt-2 border-t">
                <input
                  type="file"
                  ref={noteFileInputRef}
                  onChange={handleNoteFileChange}
                  accept="image/*"
                  className="hidden"
                />

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className={cn(
                    "flex-shrink-0",
                    !orderId && "opacity-50 cursor-not-allowed",
                  )}
                  onClick={() => {
                    if (!orderId) {
                      toast({
                        title: "Acción no disponible",
                        description:
                          "Primero debe crear la venta para agregar notas",
                        variant: "destructive",
                      });
                      return;
                    }
                    noteFileInputRef.current?.click();
                  }}
                  disabled={!orderId}
                >
                  <Paperclip className="w-4 h-4" />
                </Button>
                <div
                  className="flex-1"
                  onClick={() => {
                    if (!orderId) {
                      toast({
                        title: "Acción no disponible",
                        description:
                          "Primero debe crear la venta para agregar notas",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  <Input
                    placeholder={
                      orderId
                        ? "Escribir nota..."
                        : "Guarde la venta para agregar notas"
                    }
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    onKeyDown={handleNoteKeyDown}
                    disabled={!orderId}
                    className={cn("w-full", !orderId && "cursor-not-allowed")}
                  />
                </div>
                <Button
                  type="button"
                  size="icon"
                  className={cn(
                    "flex-shrink-0",
                    !orderId && "opacity-50 cursor-not-allowed",
                  )}
                  onClick={() => {
                    if (!orderId) {
                      toast({
                        title: "Acción no disponible",
                        description:
                          "Primero debe crear la venta para agregar notas",
                        variant: "destructive",
                      });
                      return;
                    }
                    addNote();
                  }}
                  disabled={
                    !orderId || (!newNoteText.trim() && !noteImagePreview)
                  }
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
      )}

      {/* Voucher Preview Modal */}
      <VoucherPreviewModal
        open={voucherModalOpen}
        onOpenChange={setVoucherModalOpen}
        voucherSrc={selectedVoucherPreview}
        completed={selectedVoucherCompleted}
        paymentId={selectedVoucherPaymentId}
        onConfirmPayment={async (paymentId) => {
          await confirmPayment(paymentId);
          setSelectedVoucherCompleted(true);
        }}
      />

      <SalesHistoryModal
        orders={orderSituationTable}
        open={historyModalOpen}
        onOpenChange={setHistoryModalOpen}
      />

      <SalesReturnsModal
        open={returnsModalOpen}
        onOpenChange={setReturnsModalOpen}
        orderId={createdOrderId}
        returns={phyReturns}
      />

      <SalesCambiosModal
        open={cambiosModalOpen}
        onOpenChange={setCambiosModalOpen}
        orderId={createdOrderId}
        returns={cambiosReturns}
      />

      <Dialog
        open={franchiseProductsModalOpen}
        onOpenChange={setFranchiseProductsModalOpen}
      >
        <DialogContent className="sm:max-w-[720px] max-h-[90vh] flex flex-col">
          <DialogHeader className="shrink-0">
            <DialogTitle>Enviado a franquiciado</DialogTitle>
            <DialogDescription>
              Productos enviados y cantidades recibidas por franquicia.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-auto flex-1">
            <div className="flex flex-row gap-2 px-2 py-4">
              <Input
                placeholder="Buscar producto"
                value={franchiseProductsSearchInput}
                onChange={(e) => setFranchiseProductsSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setFranchiseProductsSearchQuery(franchiseProductsSearchInput);
                    setFranchiseProductsPage(1);
                  }
                }}
              />
              <Button
                className="flex-shrink-0"
                size="icon"
                type="button"
                onClick={() => {
                  setFranchiseProductsSearchQuery(franchiseProductsSearchInput);
                  setFranchiseProductsPage(1);
                }}
              >
                <Search />
              </Button>
            </div>
            <Table className="px-2">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">Imagen</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead className="w-24 text-center">Enviado</TableHead>
                  <TableHead className="w-40 text-center">
                    Recibido
                  </TableHead>
                  <TableHead className="w-40 text-center">
                    Diferencia
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedFranchiseProducts.map((product, index) => (
                  <TableRow key={`${product.variationId}-${index}`}>
                    <TableCell>
                      <img
                        src={product.imageUrl ?? placeholderImage}
                        alt={product.productName}
                        className="w-12 h-12 object-cover rounded"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {product.productName} (
                          {product.variationName.replace(/ \/ /g, " - ")})
                        </span>
                        <span className="text-sm text-muted-foreground">
                          SKU: {product.sku || "-"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      {product.quantity}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-center",
                        (product.receivedByFranchise ?? 0) === product.quantity
                          ? "text-success"
                          : (product.receivedByFranchise ?? 0) > 0
                            ? "text-warning"
                            : "text-destructive",
                      )}
                    >
                      {product.receivedByFranchise ?? 0}
                    </TableCell>
                    <TableCell className="text-center">
                      {/* Mientras haya diferencia, el franquiciado no puede
                          ingresar la prenda: se resuelve desde "Cantidades por
                          confirmar" en Ventas a franquicias. */}
                      {(product.receivedByFranchise ?? 0) === product.quantity ? (
                        "-"
                      ) : (
                        <Badge variant="warning">
                          {(product.receivedByFranchise ?? 0) - product.quantity}
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <PaginationBar
              pagination={{
                p_page: franchiseProductsPage,
                p_size: franchiseProductsPageSize,
                total: filteredFranchiseProducts.length,
              }}
              onPageChange={setFranchiseProductsPage}
              onPageSizeChange={(size) => {
                setFranchiseProductsPageSize(size);
                setFranchiseProductsPage(1);
              }}
            />
          </div>
        </DialogContent>
      </Dialog>

      <CancelOrderModal
        open={cancelModalOpen}
        onOpenChange={setCancelModalOpen}
        orderId={createdOrderId}
        paidAmount={cancelPaidAmount}
        paymentMethods={allPaymentMethods}
        saving={cancelling}
        onConfirm={confirmCancelOrder}
      />

      {createdOrderId && (
        <SalesInvoicesModal
          orderId={createdOrderId}
          orderTotal={total}
          saleTypeId={Number(formData.saleType) || 0}
          open={invoicesModalOpen}
          onOpenChange={setInvoicesModalOpen}
        />
      )}
    </div>
  );
};

export default CreateSale;
