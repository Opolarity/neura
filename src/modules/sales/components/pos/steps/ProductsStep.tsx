import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableSkeletonRows } from "@/shared/components/table-loading";
import { Search, Plus, Minus, Trash2, ShoppingCart, Percent, ChevronDown, ChevronUp, User, X } from "lucide-react";
import type { POSCartItem } from "../../../types/POS.types";
import type { PaginatedProductVariation, PaginationMeta, OrderDiscount } from "../../../types";
import type { OrderDiscountRule, RuleApplication } from "../../../rules/applyPriceRules";
import { shippingRuleName, type ShippingRule } from "../../../rules/shippingRule";
import {
  discountsWithoutLine,
  ruleApplicationLabel,
  ruleLineKey,
  ruleSavingKey,
  type LineRuleLabel,
} from "../../../rules/ruleSavings";
import { CouponInput } from "../../CouponInput";
import { formatCurrency } from "../../../adapters/POS.adapter";
import { useState } from "react";
import { cn } from "@/shared/utils/utils";
import { Separator } from "@/components/ui/separator";
import { Toggle } from "@/components/ui/toggle";
import { DiscountUnitToggle } from "../../DiscountUnitToggle";
import {
  clampPercent,
  formatPercent,
  type DiscountUnit,
} from "../../../utils/percentDiscount";

// Los mensajes de regla pueden traer HTML pensado para el ecommerce: en el POS se
// muestran como texto plano.
const stripHtml = (text: string) => text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

interface ProductsStepProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onScan: (code: string) => void;
  products: PaginatedProductVariation[];
  productsLoading: boolean;
  cart: POSCartItem[];
  onAddToCart: (product: PaginatedProductVariation) => boolean;
  onUpdateQuantity: (
    index: number,
    field: "quantity" | "discountAmount" | "discountPercent",
    value: number | null,
  ) => void;
  onRemoveFromCart: (index: number) => void;
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  priceListId: string;
  total: number;
  subtotal: number;
  discountAmount: number;
  stockTypes: Array<{ id: number; name: string }>;
  selectedStockTypeId: string;
  onStockTypeChange: (value: string) => void;
  orderDiscounts: OrderDiscount[];
  /** Con `percent` (con signo) el monto se calcula sobre el subtotal (S-379). */
  onAddOrderDiscount: (name: string, amount: number, percent?: number) => void;
  onRemoveOrderDiscount: (id: string) => void;
  appliedRules: { message: string; rule_name: string }[];
  ruleDiscounts: OrderDiscountRule[];
  shippingRule: ShippingRule | null;
  /** T-1158: cada vez que se aplicó cada regla y lo que ahorró cada variación (ya incluido en los precios). */
  ruleApplications: Map<string, RuleApplication[]>;
  variationRuleSavings: Map<number, number>;
  /** Reglas de cada línea del carrito (`ruleLineKey`), para nombrarlas junto a su precio. */
  cartRuleLabels: Map<string, LineRuleLabel[]>;
  couponCode: string | null;
  couponError: string | null;
  onApplyCoupon: (code: string) => void;
  onRemoveCoupon: () => void;
  onClearCouponError: () => void;
  customerName?: string;
  customerLastname?: string;
  customerDocumentNumber?: string;
  isAnonymousPurchase?: boolean;
}

export default function ProductsStep({
  searchQuery,
  onSearchChange,
  onScan,
  products,
  productsLoading,
  cart,
  onAddToCart,
  onUpdateQuantity,
  onRemoveFromCart,
  pagination,
  priceListId,
  total,
  subtotal,
  discountAmount,
  stockTypes,
  selectedStockTypeId,
  onStockTypeChange,
  orderDiscounts,
  onAddOrderDiscount,
  onRemoveOrderDiscount,
  appliedRules,
  ruleDiscounts,
  shippingRule,
  ruleApplications,
  variationRuleSavings,
  cartRuleLabels,
  couponCode,
  couponError,
  onApplyCoupon,
  onRemoveCoupon,
  onClearCouponError,
  customerName,
  customerLastname,
  customerDocumentNumber,
  isAnonymousPurchase,
}: ProductsStepProps) {
  const [inputValue, setInputValue] = useState(searchQuery);
  const [expandedDiscounts, setExpandedDiscounts] = useState<Set<number>>(new Set());
  const [showAddDiscount, setShowAddDiscount] = useState(false);
  const [newDiscountName, setNewDiscountName] = useState("");
  const [newDiscountAmount, setNewDiscountAmount] = useState("");
  // El signo lo elige el usuario en el toggle, no lo escribe en el monto: negativo
  // resta del total y positivo suma, igual que en la creación de venta.
  const [newDiscountSign, setNewDiscountSign] = useState<"negative" | "positive">(
    "negative",
  );
  // S-379: el ajuste se escribe en soles o en % del subtotal.
  const [newDiscountUnit, setNewDiscountUnit] = useState<DiscountUnit>("amount");

  const toggleDiscount = (index: number) => {
    setExpandedDiscounts(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };
  const getProductPrice = (product: PaginatedProductVariation): number => {
    const priceEntry = product.prices.find(
      (p) => p.price_list_id === parseInt(priceListId)
    );
    return priceEntry?.sale_price || priceEntry?.price || 0;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <ShoppingCart className="w-5 h-5 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Seleccion de Productos</h2>
      </div>

      <div className="grid grid-cols-5 gap-6 h-[calc(100vh-220px)]">
        {/* Product search and list */}
        <div className="col-span-3 space-y-4">
          <Card>
            <CardContent className="pt-4">
              {/* Search bar and stock type selector */}
              <div className="flex gap-2 mb-4">
                <div className="flex-1 flex gap-2">
                  <Input
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        onScan(inputValue);
                        setInputValue("");
                      }
                    }}
                    placeholder="Escanear SKU o buscar por nombre..."
                  />
                  <Button variant="outline" onClick={() => onSearchChange(inputValue)}>
                    <Search className="w-4 h-4" />
                  </Button>
                </div>
                <Select value={selectedStockTypeId} onValueChange={onStockTypeChange}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Tipo inventario" />
                  </SelectTrigger>
                  <SelectContent>
                    {stockTypes.map((st) => (
                      <SelectItem key={st.id} value={String(st.id)}>
                        {st.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Products table */}
              <TableLoadingArea loading={productsLoading} rowCount={products.length} className="h-full">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Producto</TableHead>
                      <TableHead className="text-center">Stock</TableHead>
                      <TableHead className="text-right">Precio</TableHead>
                      <TableHead className="w-20"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {productsLoading && products.length === 0 ? (
                      <TableSkeletonRows rows={pagination.size}>
                        <SkeletonCell lines={2} className="w-40" />
                        <SkeletonCell align="center" className="w-16" />
                        <SkeletonCell align="right" className="w-16" />
                        <SkeletonCell variant="actions" count={1} />
                      </TableSkeletonRows>
                    ) : products.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                          {searchQuery
                            ? "No se encontraron productos"
                            : "Ingrese un termino de busqueda"}
                        </TableCell>
                      </TableRow>
                    ) : (
                      products.map((product) => (
                        <TableRow key={product.variationId}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              {product.imageUrl ? (
                                <img
                                  src={product.imageUrl}
                                  alt={product.productTitle}
                                  className="w-10 h-10 rounded object-cover"
                                />
                              ) : (
                                <div className="w-10 h-10 bg-muted rounded flex items-center justify-center">
                                  <ShoppingCart className="w-4 h-4 text-muted-foreground" />
                                </div>
                              )}
                              <div>
                                <div className="font-medium text-sm">
                                  {product.productTitle}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {product.terms.map((t) => t.name).join(" / ") ||
                                    product.sku}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={
                                product.stock > 0
                                  ? "text-success"
                                  : "text-destructive"
                              }
                            >
                              {product.stock}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            S/ {formatCurrency(getProductPrice(product))}
                          </TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => onAddToCart(product)}
                              disabled={product.stock <= 0}
                              className="text-primary hover:text-primary/80"
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableLoadingArea>

              {/* Pagination info */}
              {pagination.total > 0 && (
                <div className="text-xs text-muted-foreground mt-4 text-center">
                  Mostrando {products.length} de {pagination.total} productos
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Cart */}
        <Card className="col-span-2 h-full flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <ShoppingCart className="w-4 h-4" />
                Carrito ({cart.length})
              </CardTitle>
              {cart.length > 0 && (
                <span className="text-lg font-bold">
                  S/ {formatCurrency(total)}
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto">
            {/* Customer info card */}
            {(customerName || isAnonymousPurchase) && (
              <div className="bg-muted rounded-lg p-3 mb-3">
                <div className="flex items-center gap-2 text-xs font-medium mb-1">
                  <User className="w-3 h-3" />
                  CLIENTE SELECCIONADO
                </div>
                <div className="font-medium text-sm">
                  {isAnonymousPurchase ? "Venta anónima" : `${customerName} ${customerLastname || ""}`}
                </div>
                {customerDocumentNumber && !isAnonymousPurchase && (
                  <div className="text-xs text-muted-foreground">
                    Doc: {customerDocumentNumber}
                  </div>
                )}
              </div>
            )}
            {cart.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                Agregue productos al carrito
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((item, index) => {
                  const itemTotal = item.quantity * item.price;
                  const itemDiscount = item.discountAmount * item.quantity;
                  const itemFinal = itemTotal - itemDiscount;
                  // T-1158: lo que las reglas le descontaron a la línea (ya está en el precio).
                  const lineRuleSaving = item.isGift ? undefined : variationRuleSavings.get(item.variationId);
                  const ruleLabels = cartRuleLabels.get(ruleLineKey(item));

                  return (
                    <div
                      key={`${item.variationId}-${item.stockTypeId}`}
                      className="border rounded-lg p-3"
                    >
                      <div className="flex items-start gap-3">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.productName}
                            className="w-12 h-12 rounded object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-muted rounded flex items-center justify-center">
                            <ShoppingCart className="w-4 h-4 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">
                            {item.productName}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {item.variationName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {lineRuleSaving ? (
                              <span className="mr-1 line-through">S/ {formatCurrency(item.originalPrice)}</span>
                            ) : null}
                            S/ {formatCurrency(item.price)} c/u
                          </div>
                          {ruleLabels?.map((rule, i) => (
                            <div key={i} className="text-xs font-medium text-primary break-words">
                              {rule.detail ? `${rule.name} · ${rule.detail}` : rule.name}
                            </div>
                          ))}
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 text-destructive hover:text-destructive/80"
                          onClick={() => onRemoveFromCart(index)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>

                      {/* Quantity controls */}
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center gap-2">
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-7 w-7"
                            onClick={() =>
                              onUpdateQuantity(index, "quantity", item.quantity - 1)
                            }
                            disabled={item.quantity <= 1}
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                          <span className="w-8 text-center text-sm font-medium">
                            {item.quantity}
                          </span>
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-7 w-7"
                            onClick={() =>
                              onUpdateQuantity(index, "quantity", item.quantity + 1)
                            }
                            disabled={item.quantity >= item.maxStock}
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                        <div className="text-right">
                          {/* T-1158: con promo, el total tachado es a precio de lista. */}
                          {(lineRuleSaving || itemDiscount > 0) && (
                            <div className="text-xs text-muted-foreground line-through">
                              S/ {formatCurrency(lineRuleSaving ? item.originalPrice * item.quantity : itemTotal)}
                            </div>
                          )}
                          <div className="font-semibold text-sm">
                            S/ {formatCurrency(itemFinal)}
                          </div>
                        </div>
                      </div>

                      {/* Per-item discount toggle */}
                      <button
                        type="button"
                        className="font-medium flex items-center gap-1 text-xs hover:underline mt-2"
                        onClick={() => toggleDiscount(index)}
                      >
                        <Percent className="w-3 h-3" />
                        {expandedDiscounts.has(index) ? "Ocultar descuento" : "Añadir descuento"}
                        {expandedDiscounts.has(index) ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>

                      {expandedDiscounts.has(index) && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-xs text-muted-foreground whitespace-nowrap">Dcto. x und:</span>
                          {/* S-379: en % se guarda igual en S/ por unidad, calculado sobre el precio. */}
                          <Input
                            type="number"
                            min={0}
                            max={item.discountPercent != null ? 100 : item.price}
                            step={0.01}
                            value={(item.discountPercent != null ? item.discountPercent : item.discountAmount) || ""}
                            onChange={(e) => {
                              const value = parseFloat(e.target.value) || 0;
                              if (item.discountPercent != null) {
                                onUpdateQuantity(index, "discountPercent", clampPercent(value));
                              } else {
                                onUpdateQuantity(index, "discountAmount", Math.min(value, item.price));
                              }
                            }}
                            className="h-7 text-xs w-24"
                            placeholder={item.discountPercent != null ? "0" : "0.00"}
                          />
                          <DiscountUnitToggle
                            value={item.discountPercent != null ? "percent" : "amount"}
                            onChange={(unit) =>
                              onUpdateQuantity(index, "discountPercent", unit === "percent" ? 0 : null)
                            }
                          />
                          {item.discountPercent != null && item.discountAmount > 0 && (
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                              = S/ {formatCurrency(item.discountAmount)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Summary section with discounts */}
                <Separator className="my-2" />
                <div className="space-y-1 px-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>S/ {formatCurrency(subtotal)}</span>
                  </div>

                  {/* Cupón (T-340): su regla vuelve del motor como cualquier otra */}
                  <CouponInput
                    appliedCode={couponCode}
                    error={couponError}
                    onApply={onApplyCoupon}
                    onRemove={onRemoveCoupon}
                    onClearError={onClearCouponError}
                  />

                  {/* Reglas de precio aplicadas por el motor (T-358) que su línea no nombra ya */}
                  {discountsWithoutLine(ruleDiscounts, ruleApplications, cartRuleLabels).map((r, i) => {
                    // Monto 0 = el descuento ya viene aplicado al precio de cada línea (o al
                    // envío); debajo se lista cada vez que se aplicó (T-1158).
                    const applications =
                      r.discount_amount === 0 ? (ruleApplications.get(ruleSavingKey(r.name)) ?? []) : [];
                    const includedIn =
                      applications.some((a) => a.kind === "shipping") || r.name === shippingRuleName(shippingRule)
                        ? "Inc. en envío"
                        : "Inc. en productos";
                    return (
                      <div key={`${r.code}-${r.name}-${i}`} className="flex flex-col text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="min-w-0 truncate text-muted-foreground" title={r.name}>{r.name}</span>
                          {r.discount_amount !== 0 ? (
                            <span className={cn("shrink-0", r.discount_amount >= 0 ? "text-success" : "text-destructive")}>
                              {r.discount_amount >= 0 ? "+" : "-"}S/ {formatCurrency(Math.abs(r.discount_amount))}
                            </span>
                          ) : (
                            <span className="shrink-0 text-muted-foreground">{includedIn}</span>
                          )}
                        </div>
                        {applications.length > 0 && (
                          <ul className="ml-1 mt-0.5 flex flex-col gap-0.5 border-l pl-2 text-muted-foreground">
                            {applications.map((a, j) => (
                              <li key={j} className="flex justify-between gap-2">
                                <span>{ruleApplicationLabel(a)}</span>
                                <span className="shrink-0">
                                  {a.discount_amount > 0 ? "-" : "+"}S/ {formatCurrency(Math.abs(a.discount_amount))}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                  {/* Sin mensaje propio, el motor manda el nombre de la regla, que ya se muestra */}
                  {appliedRules
                    .filter((rule) => ruleSavingKey(stripHtml(rule.message)) !== ruleSavingKey(rule.rule_name))
                    .map((rule, i) => (
                      <div key={`msg-${i}`} className="text-xs text-success">
                        {stripHtml(rule.message)}
                      </div>
                    ))}

                  {/* Custom order discounts */}
                  {orderDiscounts.map((d) => (
                    <div key={d.id} className="flex justify-between text-xs items-center">
                      <span className="text-muted-foreground truncate max-w-[140px]" title={d.name}>
                        {d.name}
                        {d.percent != null && ` (${formatPercent(d.percent)})`}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className={cn("text-xs", d.amount >= 0 ? "text-success" : "text-destructive")}>
                          {d.amount >= 0 ? "+" : "-"}S/ {formatCurrency(Math.abs(d.amount))}
                        </span>
                        <Button type="button" variant="ghost" size="icon" className="h-4 w-4" onClick={() => onRemoveOrderDiscount(d.id!)}>
                          <X className="w-3 h-3 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  {/* Add discount */}
                  {showAddDiscount ? (
                    <div className="space-y-1 p-2 border rounded-md bg-muted/30">
                      <Input
                        placeholder="Nombre"
                        value={newDiscountName}
                        onChange={(e) => setNewDiscountName(e.target.value)}
                        className="h-6 text-xs"
                      />
                      <div className="flex gap-1">
                        <Toggle
                          variant="outline"
                          pressed={newDiscountSign === "positive"}
                          onPressedChange={(pressed) =>
                            setNewDiscountSign(pressed ? "positive" : "negative")
                          }
                          title={
                            newDiscountSign === "positive"
                              ? "Positivo: suma al total"
                              : "Negativo: resta del total"
                          }
                          aria-label={
                            newDiscountSign === "positive"
                              ? "Positivo: suma al total"
                              : "Negativo: resta del total"
                          }
                          className="h-6 w-6 shrink-0 p-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                        >
                          {newDiscountSign === "positive" ? (
                            <Plus className="w-3 h-3" />
                          ) : (
                            <Minus className="w-3 h-3" />
                          )}
                        </Toggle>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max={newDiscountUnit === "percent" ? 100 : undefined}
                          placeholder={newDiscountUnit === "percent" ? "% del subtotal" : "Monto"}
                          value={newDiscountAmount}
                          onChange={(e) => setNewDiscountAmount(e.target.value)}
                          className="h-6 text-xs flex-1"
                        />
                        <DiscountUnitToggle value={newDiscountUnit} onChange={setNewDiscountUnit} />
                        <Button
                          type="button"
                          size="sm"
                          className="h-6 text-xs px-2"
                          onClick={() => {
                            const amt = parseFloat(newDiscountAmount);
                            if (!newDiscountName.trim() || isNaN(amt) || amt === 0) return;
                            const sign = newDiscountSign === "negative" ? -1 : 1;
                            if (newDiscountUnit === "percent") {
                              // El monto lo calcula el POS sobre el subtotal, y se recalcula si cambia.
                              const pct = clampPercent(Math.abs(amt));
                              if (pct === 0) return;
                              onAddOrderDiscount(newDiscountName.trim(), 0, sign * pct);
                            } else {
                              onAddOrderDiscount(newDiscountName.trim(), sign * Math.abs(amt));
                            }
                            setNewDiscountName("");
                            setNewDiscountAmount("");
                            setNewDiscountSign("negative");
                            setNewDiscountUnit("amount");
                            setShowAddDiscount(false);
                          }}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs px-2"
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
                      className="font-medium text-xs hover:underline flex items-center gap-1"
                      onClick={() => setShowAddDiscount(true)}
                    >
                      <Plus className="w-3 h-3" />
                      Añadir descuento
                    </button>
                  )}

                  {/* Total discount */}
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-muted-foreground">Descuento Total</span>
                    <span
                      className={cn(
                        discountAmount > 0
                          ? "text-primary"
                          : discountAmount < 0
                            ? "text-destructive"
                            : "text-muted-foreground",
                      )}
                    >
                      {discountAmount > 0 ? "+" : discountAmount < 0 ? "-" : ""}S/{" "}
                      {formatCurrency(Math.abs(discountAmount))}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}