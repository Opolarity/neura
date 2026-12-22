import { useEffect, useRef, useState } from "react";
import GuiaRemisionModal, { type GuiaRemisionData } from "../../GuiaRemisionModal";
import { useInvoicePrint } from "@/modules/invoices/hooks/useInvoicePrint";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableStatusRow } from "@/shared/components/table-loading";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { ArrowUp, CheckCircle2, ChevronDown, Code, Eye, FileText, Loader2, Printer, Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchOrderPaidAmount } from "../../../services";
import { getSalePaymentStatusFromAmounts } from "../../../utils/salePaymentStatus";
import { buildVariantTitle } from "../../../utils/buildVariantTitle";
import {
  SHIPPING_ITEM_DESCRIPTION,
  SHIPPING_MEASUREMENT_UNIT,
  calcShippingAmounts,
} from "@/modules/invoices/utils/shippingItem";
import { prorateGlobalDiscount, sumGlobalOrderDiscounts } from "@/modules/invoices/utils/orderDiscounts";
import { withFreeItemReference } from "@/modules/invoices/services/freeItems.service";
import { useToast } from "@/hooks/use-toast";
import { formatDateDisplay } from "@/shared/utils/date";
import { invokeFunction } from "@/integrations/supabase/invokeFunction";
import { toastError } from "@/shared/utils/toastError";

interface Invoice {
  id: number;
  tax_serie: string | null;
  total_amount: number;
  client_name: string | null;
  customer_document_number: string;
  created_at: string;
  invoice_type_id?: number;
  declared: boolean;
  invoice_number: string | null;
  pdf_url: string | null;
  xml_url: string | null;
}

interface InvoiceType {
  id: number;
  name: string;
  code: string;
  is_active: boolean;
}

interface InvoicingStepProps {
  orderId: number;
  orderTotal: number;
  saleTypeId: number;
  onNewSale: () => void;
  autoEmitTypeCode?: string | null;
  onAutoEmitComplete?: () => void;
}

export default function InvoicingStep({
  orderId,
  orderTotal,
  saleTypeId,
  onNewSale,
  autoEmitTypeCode,
  onAutoEmitComplete,
}: InvoicingStepProps) {
  const { toast } = useToast();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [invoiceTypes, setInvoiceTypes] = useState<InvoiceType[]>([]);
  const [isFullyPaid, setIsFullyPaid] = useState(false);
  const [creating, setCreating] = useState(false);
  const [pendingInvoiceType, setPendingInvoiceType] = useState<InvoiceType | null>(null);
  const [pendingEmitInvoice, setPendingEmitInvoice] = useState<Invoice | null>(null);
  const [emitting, setEmitting] = useState(false);
  const [pendingValidation, setPendingValidation] = useState<{
    vinculatedInvoiceId?: number;
    vinculatedTypeCode?: string;
  } | null>(null);
  const autoEmitTriggeredRef = useRef(false);

  const [guiaModalOpen, setGuiaModalOpen] = useState(false);
  const [pendingGuiaInvoiceType, setPendingGuiaInvoiceType] = useState<InvoiceType | null>(null);
  const { printInvoice, printingId } = useInvoicePrint();

  useEffect(() => {
    if (orderId) {
      fetchInvoices();
      checkPaymentStatus();
      fetchInvoiceTypes();
    }
  }, [orderId]);

  useEffect(() => {
    if (!autoEmitTypeCode || invoiceTypes.length === 0 || !orderId || autoEmitTriggeredRef.current) return;
    autoEmitTriggeredRef.current = true;
    handleAutoCreateAndEmit(autoEmitTypeCode);
  }, [autoEmitTypeCode, invoiceTypes, orderId]);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("order_invoices")
        .select("invoice_id")
        .eq("order_id", orderId);

      if (error || !data || data.length === 0) {
        setInvoices([]);
        setLoading(false);
        return;
      }

      const invoiceIds = data.map((oi) => oi.invoice_id);
      const { data: invoicesData, error: invoicesError } = await supabase
        .from("invoices")
        .select("id, tax_serie, total_amount, client_name, customer_document_number, created_at, invoice_type_id, declared, invoice_number, pdf_url, xml_url")
        .in("id", invoiceIds);

      if (invoicesError || !invoicesData) {
        setInvoices([]);
      } else {
        setInvoices(invoicesData);
      }
    } catch {
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const checkPaymentStatus = async () => {
    try {
      const totalPaid = await fetchOrderPaidAmount(orderId);
      setIsFullyPaid(getSalePaymentStatusFromAmounts(totalPaid, orderTotal) === "paid");
    } catch {
      setIsFullyPaid(false);
    }
  };

  const fetchInvoiceTypes = async () => {
    try {
      const { data: modules } = await supabase
        .from("modules")
        .select("id")
        .eq("code", "INV")
        .single();

      if (!modules) return;

      const { data, error } = await supabase
        .from("types")
        .select("id, name, code, is_active")
        .eq("module_id", modules.id)
        .order("id");

      if (!error && data) {
        setInvoiceTypes(data);
      }
    } catch {
      // ignore
    }
  };

  const validateNonInvInvoice = async (
    selectedType: InvoiceType
  ): Promise<{ valid: boolean; error?: string; vinculatedInvoiceId?: number; vinculatedTypeCode?: string }> => {
    const existingTypeIds = invoices.map((i) => i.invoice_type_id).filter(Boolean);

    let existingCodes: { id: number; code: string }[] = [];
    if (existingTypeIds.length > 0) {
      const { data } = await supabase
        .from("types")
        .select("id, code")
        .in("id", existingTypeIds as number[]);
      existingCodes = data || [];
    }

    const existingCodeValues = existingCodes.map((t) => t.code);

    if (existingTypeIds.includes(selectedType.id)) {
      return { valid: false, error: "Ya existe un comprobante de este tipo vinculado a la orden." };
    }

    if (
      (selectedType.code === "1" || selectedType.code === "2") &&
      existingCodeValues.some((c) => c === "1" || c === "2")
    ) {
      return { valid: false, error: "Ya existe una Factura o Boleta vinculada a esta orden. No se puede crear otra." };
    }

    if (selectedType.code === "3" || selectedType.code === "4") {
      if (!existingCodeValues.some((c) => c === "1" || c === "2")) {
        return { valid: false, error: "Debe existir una Factura o Boleta antes de crear este tipo de comprobante." };
      }

      const parentTypeId = existingCodes.find((t) => t.code === "1" || t.code === "2");
      if (parentTypeId) {
        const parentInvoice = invoices.find((i) => i.invoice_type_id === parentTypeId.id);
        if (parentInvoice && !parentInvoice.declared) {
          return { valid: false, error: "La Factura o Boleta vinculada debe estar emitida (declarada) antes de crear una Nota de Crédito o Débito." };
        }
      }
    }

    // Solo cuentan los pagos confirmados (completed = true) con importe positivo: un pago
    // pendiente no cancela la orden, y basta con que los confirmados cubran el total.
    const totalPaid = await fetchOrderPaidAmount(orderId);
    if (getSalePaymentStatusFromAmounts(totalPaid, orderTotal) !== "paid") {
      return { valid: false, error: "La suma de pagos no coincide con el total de la orden." };
    }

    let vinculatedInvoiceId: number | undefined;
    let vinculatedTypeCode: string | undefined;
    if (selectedType.code === "3" || selectedType.code === "4") {
      const parentCode = existingCodes.find((t) => t.code === "1" || t.code === "2");
      if (parentCode) {
        const parentInvoice = invoices.find((i) => i.invoice_type_id === parentCode.id);
        vinculatedInvoiceId = parentInvoice?.id;
        vinculatedTypeCode = parentCode.code;
      }
    }

    return { valid: true, vinculatedInvoiceId, vinculatedTypeCode };
  };

  const getSerieForType = async (
    typeCode: string,
    vinculatedTypeCode?: string
  ): Promise<string | null> => {
    if (typeCode === "INV") return null;

    try {
      const { data: saleType, error: stError } = await supabase
        .from("sale_types")
        .select("factura_serie_id, boleta_serie_id, guia_remitente_serie_id")
        .eq("id", saleTypeId)
        .single();

      if (stError || !saleType) return null;

      let serieId: number | null = null;

      if (typeCode === "1") {
        serieId = saleType.factura_serie_id;
      } else if (typeCode === "2") {
        serieId = saleType.boleta_serie_id;
      } else if (typeCode === "7") {
        serieId = (saleType as any).guia_remitente_serie_id || null;
      } else if (typeCode === "3" || typeCode === "4") {
        if (vinculatedTypeCode === "1") {
          serieId = saleType.factura_serie_id;
        } else if (vinculatedTypeCode === "2") {
          serieId = saleType.boleta_serie_id;
        }
      }

      if (!serieId) return null;

      const { data: serie, error: serieError } = await supabase
        .from("invoice_series")
        .select("serie")
        .eq("id", serieId)
        .single();

      if (serieError || !serie) return null;

      return serie.serie || null;
    } catch {
      return null;
    }
  };

  const handleSelectInvoiceType = async (invoiceType: InvoiceType) => {
    if (invoiceType.code === "7") {
      setPendingGuiaInvoiceType(invoiceType);
      setGuiaModalOpen(true);
      return;
    }

    if (invoiceType.code === "INV") {
      setPendingInvoiceType(invoiceType);
      return;
    }

    // For POS, orders are already in "Completado" state, so skip that check
    const result = await validateNonInvInvoice(invoiceType);
    if (!result.valid) {
      toast({ title: "No se puede crear", description: result.error, variant: "destructive" });
      return;
    }

    setPendingInvoiceType(invoiceType);
    setPendingValidation(result);
  };

  const handleCreateGuia = async (greData: GuiaRemisionData) => {
    if (!pendingGuiaInvoiceType) return;
    setCreating(true);
    try {
      const taxSerie = await getSerieForType("7");

      const { data: order, error: orderError } = await supabase
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .single();

      if (orderError || !order) {
        toast({ title: "Error", description: "No se pudo obtener la orden", variant: "destructive" });
        return;
      }

      const { data: orderProducts, error: productsError } = await supabase
        .from("order_products")
        .select("*, variations:product_variation_id(id, sku, product_id, products:product_id(title), variation_terms(terms(name)))")
        .eq("order_id", orderId);

      if (productsError || !orderProducts) {
        toast({ title: "Error", description: "No se pudieron obtener los productos", variant: "destructive" });
        return;
      }

      const items = orderProducts.map((op: any) => {
        const baseTitle = op.variations?.products?.title || op.product_name || `Producto ${op.product_variation_id}`;
        return {
          description: buildVariantTitle(op, baseTitle),
          quantity: Number(op.quantity),
          measurement_unit: "NIU",
          unit_price: 0,
          discount: 0,
          igv: 0,
          total: 0,
        };
      });

      const clientName = [order.customer_name, order.customer_lastname].filter(Boolean).join(" ") || null;

      const body = {
        invoice_type_id: pendingGuiaInvoiceType.id,
        tax_serie: taxSerie,
        invoice_number: null,
        declared: false,
        customer_document_type_id: order.document_type,
        customer_document_number: order.document_number,
        client_name: clientName,
        client_email: order.email || null,
        client_address: order.address || null,
        total_amount: 0,
        total_taxes: 0,
        items,
        order_id: orderId,
        gre: greData,
      };

      await invokeFunction("create-invoice", { body });

      toast({ title: "Éxito", description: "Guía de remisión creada correctamente", variant: "success" });
      setGuiaModalOpen(false);
      setPendingGuiaInvoiceType(null);
      fetchInvoices();
    } catch (err) {
      toastError(err, "Error al crear la guía de remisión");
    } finally {
      setCreating(false);
    }
  };

  const handleCreateInvoice = async (invoiceType: InvoiceType) => {
    setCreating(true);
    try {
      const isNonInv = invoiceType.code !== "INV";

      const taxSerie = await getSerieForType(
        invoiceType.code,
        isNonInv ? pendingValidation?.vinculatedTypeCode : undefined
      );

      const { data: order, error: orderError } = await supabase
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .single();

      if (orderError || !order) {
        toast({ title: "Error", description: "No se pudo obtener la orden", variant: "destructive" });
        return;
      }

      const { data: orderProducts, error: productsError } = await supabase
        .from("order_products")
        .select("*, variations:product_variation_id(id, sku, product_id, products:product_id(title), variation_terms(terms(name)))")
        .eq("order_id", orderId);

      if (productsError || !orderProducts) {
        toast({ title: "Error", description: "No se pudieron obtener los productos", variant: "destructive" });
        return;
      }

      const { data: orderDiscounts } = await supabase
        .from("order_discounts")
        .select("code, discount_amount")
        .eq("order_id", orderId);

      let customerDocumentEstateCode: string | null = null;
      if (isNonInv) {
        const { data: docType } = await supabase
          .from("document_types")
          .select("state_code")
          .eq("id", order.document_type)
          .single();
        customerDocumentEstateCode = docType?.state_code || null;
      }

      const totalAmount = Number(order.total);
      const totalTaxes = totalAmount - (totalAmount / 1.18);

      // Los regalos van con su precio normal y un descuento igual (S-404).
      const pricedProducts = await withFreeItemReference([order], orderProducts);
      const productItems = pricedProducts.map((op: any) => {
        // T-630: order_products.product_discount es el descuento POR UNIDAD; el
        // campo discount del comprobante es el de la linea entera.
        const lineDiscount = Number(op.product_discount || 0) * Number(op.quantity);
        const lineTotal = (Number(op.product_price) * Number(op.quantity)) - lineDiscount;
        const igv = lineTotal - (lineTotal / 1.18);
        const baseTitle = op.variations?.products?.title || op.product_name || `Producto ${op.product_variation_id}`;
        return {
          description: buildVariantTitle(op, baseTitle),
          quantity: Number(op.quantity),
          measurement_unit: "NIU",
          unit_price: Number(op.product_price),
          discount: lineDiscount,
          igv: Math.round(igv * 100) / 100,
          total: Math.round(lineTotal * 100) / 100,
        };
      });

      // Descuentos globales de la venta (order_discounts) repartidos en las líneas,
      // para que la suma de líneas cuadre con orders.total (y con total_amount).
      const items = prorateGlobalDiscount(
        productItems,
        (i) => i.unit_price,
        sumGlobalOrderDiscounts(orderDiscounts),
      );

      // Add shipping cost as line item if applicable
      if (order.shipping_cost && Number(order.shipping_cost) > 0) {
        const shippingCost = Number(order.shipping_cost);
        const { total, igv } = calcShippingAmounts(shippingCost);
        items.push({
          description: SHIPPING_ITEM_DESCRIPTION,
          quantity: 1,
          measurement_unit: SHIPPING_MEASUREMENT_UNIT,
          unit_price: shippingCost,
          discount: 0,
          igv,
          total,
        });
      }

      const clientName = [order.customer_name, order.customer_lastname].filter(Boolean).join(" ") || null;

      const body: Record<string, any> = {
        invoice_type_id: invoiceType.id,
        tax_serie: taxSerie,
        invoice_number: null,
        declared: false,
        customer_document_type_id: order.document_type,
        customer_document_number: order.document_number,
        client_name: clientName,
        total_amount: totalAmount,
        total_taxes: Math.round(totalTaxes * 100) / 100,
        items,
        order_id: orderId,
      };

      if (isNonInv) {
        body.customer_document_estate_code = customerDocumentEstateCode;
        if (pendingValidation?.vinculatedInvoiceId) {
          body.vinculated_invoice_id = pendingValidation.vinculatedInvoiceId;
        }
      }

      await invokeFunction("create-invoice", { body });

      toast({ title: "Éxito", description: `${invoiceType.name} creado correctamente`, variant: "success" });
      fetchInvoices();
    } catch (err) {
      toastError(err, "Error al crear el comprobante");
    } finally {
      setCreating(false);
    }
  };

  const handleEmitInvoice = async (invoice: Invoice) => {
    const typeCode = getInvoiceTypeCode(invoice);
    if (typeCode === "INV") {
      toast({
        title: "No se puede emitir",
        description: "El comprobante interno no se emite a SUNAT. Usa Boleta o Factura.",
        variant: "destructive",
      });
      setPendingEmitInvoice(null);
      return;
    }

    setEmitting(true);
    try {
      const fnName = typeCode === "7" ? "emit-guia" : "emit-invoice";
      await invokeFunction(fnName, {
        body: { invoice_id: invoice.id },
      });

      toast({ title: "Éxito", description: "Comprobante emitido correctamente a SUNAT", variant: "success" });
      fetchInvoices();
    } catch (err) {
      // El rechazo de SUNAT viaja como mensaje de la function: llega tal cual.
      toastError(err, "Error al emitir el comprobante", "Error de emisión");
    } finally {
      setEmitting(false);
      setPendingEmitInvoice(null);
    }
  };

  const getInvoiceTypeCode = (inv: Invoice): string | null => {
    const type = invoiceTypes.find((t) => t.id === inv.invoice_type_id);
    return type?.code || null;
  };

  const handleAutoCreateAndEmit = async (typeCode: string) => {
    const invoiceType = invoiceTypes.find((t) => t.is_active && t.code === typeCode);
    if (!invoiceType) {
      toast({ title: "Error", description: "Tipo de comprobante no encontrado", variant: "destructive" });
      onAutoEmitComplete?.();
      return;
    }

    setCreating(true);
    try {
      const taxSerie = await getSerieForType(typeCode);

      const { data: order, error: orderError } = await supabase
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .single();

      if (orderError || !order) {
        toast({ title: "Error", description: "No se pudo obtener la orden", variant: "destructive" });
        return;
      }

      const { data: orderProducts, error: productsError } = await supabase
        .from("order_products")
        .select("*, variations:product_variation_id(id, sku, product_id, products:product_id(title), variation_terms(terms(name)))")
        .eq("order_id", orderId);

      if (productsError || !orderProducts) {
        toast({ title: "Error", description: "No se pudieron obtener los productos", variant: "destructive" });
        return;
      }

      const { data: orderDiscounts } = await supabase
        .from("order_discounts")
        .select("code, discount_amount")
        .eq("order_id", orderId);

      let customerDocumentEstateCode: string | null = null;
      if (typeCode !== "INV") {
        const { data: docType } = await supabase
          .from("document_types")
          .select("state_code")
          .eq("id", order.document_type)
          .single();
        customerDocumentEstateCode = docType?.state_code || null;
      }

      const totalAmount = Number(order.total);
      const totalTaxes = totalAmount - (totalAmount / 1.18);

      // Los regalos van con su precio normal y un descuento igual (S-404).
      const pricedProducts = await withFreeItemReference([order], orderProducts);
      const productItems = pricedProducts.map((op: any) => {
        // T-630: order_products.product_discount es el descuento POR UNIDAD; el
        // campo discount del comprobante es el de la linea entera.
        const lineDiscount = Number(op.product_discount || 0) * Number(op.quantity);
        const lineTotal = (Number(op.product_price) * Number(op.quantity)) - lineDiscount;
        const igv = lineTotal - (lineTotal / 1.18);
        const baseTitle = op.variations?.products?.title || op.product_name || `Producto ${op.product_variation_id}`;
        return {
          description: buildVariantTitle(op, baseTitle),
          quantity: Number(op.quantity),
          measurement_unit: "NIU",
          unit_price: Number(op.product_price),
          discount: lineDiscount,
          igv: Math.round(igv * 100) / 100,
          total: Math.round(lineTotal * 100) / 100,
        };
      });

      // Descuentos globales de la venta (order_discounts) repartidos en las líneas,
      // para que la suma de líneas cuadre con orders.total (y con total_amount).
      const items = prorateGlobalDiscount(
        productItems,
        (i) => i.unit_price,
        sumGlobalOrderDiscounts(orderDiscounts),
      );

      if (order.shipping_cost && Number(order.shipping_cost) > 0) {
        const shippingCost = Number(order.shipping_cost);
        const { total, igv } = calcShippingAmounts(shippingCost);
        items.push({
          description: SHIPPING_ITEM_DESCRIPTION,
          quantity: 1,
          measurement_unit: SHIPPING_MEASUREMENT_UNIT,
          unit_price: shippingCost,
          discount: 0,
          igv,
          total,
        });
      }

      const clientName = [order.customer_name, order.customer_lastname].filter(Boolean).join(" ") || null;

      const body: Record<string, any> = {
        invoice_type_id: invoiceType.id,
        tax_serie: taxSerie,
        invoice_number: null,
        declared: false,
        customer_document_type_id: order.document_type,
        customer_document_number: order.document_number,
        client_name: clientName,
        total_amount: totalAmount,
        total_taxes: Math.round(totalTaxes * 100) / 100,
        items,
        order_id: orderId,
      };

      if (typeCode !== "INV") {
        body.customer_document_estate_code = customerDocumentEstateCode;
      }

      await invokeFunction("create-invoice", { body });

      // Obtener el invoice recién creado para esta orden
      const { data: orderInvoicesData } = await supabase
        .from("order_invoices")
        .select("invoice_id")
        .eq("order_id", orderId);

      let newInvoice: Invoice | null = null;
      if (orderInvoicesData && orderInvoicesData.length > 0) {
        const invoiceIds = orderInvoicesData.map((oi) => oi.invoice_id);
        const { data: latestInvoices } = await supabase
          .from("invoices")
          .select("id, tax_serie, total_amount, client_name, customer_document_number, created_at, invoice_type_id, declared, invoice_number, pdf_url, xml_url")
          .in("id", invoiceIds)
          .eq("invoice_type_id", invoiceType.id)
          .order("id", { ascending: false })
          .limit(1);
        newInvoice = latestInvoices?.[0] || null;
      }

      if (newInvoice && (typeCode === "1" || typeCode === "2")) {
        setEmitting(true);
        // El comprobante ya está creado: si la emisión a SUNAT falla se avisa,
        // pero no se propaga — eso abortaría el flujo de algo que sí ocurrió.
        try {
          await invokeFunction("emit-invoice", {
            body: { invoice_id: newInvoice.id },
          });
          toast({ title: "Éxito", description: `${invoiceType.name} emitido a SUNAT correctamente`, variant: "success" });
          printInvoice(newInvoice.id);
        } catch (emitErr) {
          toastError(emitErr, "Error al emitir a SUNAT", "Error de emisión");
        } finally {
          setEmitting(false);
        }
      } else if (newInvoice) {
        toast({ title: "Éxito", description: `${invoiceType.name} creado correctamente`, variant: "success" });
        printInvoice(newInvoice.id);
      }

      fetchInvoices();
    } catch (err: any) {
      toastError(err, "Error inesperado");
    } finally {
      setCreating(false);
      setEmitting(false);
      onAutoEmitComplete?.();
    }
  };

  return (
    <div className="space-y-6">
      {/* Success banner */}
      <Card className="border-success/30 bg-success/10">
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-success shrink-0" />
            <div>
              <h2 className="text-lg font-semibold text-success">
                ¡Venta creada exitosamente!
              </h2>
              <p className="text-sm text-success">
                Pedido <strong>#{orderId}</strong> registrado. Puedes crear comprobantes electrónicos o iniciar una nueva venta.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoicing section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Receipt className="w-4 h-4" />
              Comprobantes Electrónicos
            </CardTitle>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  disabled={!isFullyPaid || creating}
                  title={!isFullyPaid ? "La orden debe estar cancelada al 100%" : ""}
                >
                  {creating ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  ) : null}
                  Crear Comprobante
                  <ChevronDown className="h-4 w-4 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {invoiceTypes.filter((type) => type.is_active).map((type) => (
                  <DropdownMenuItem
                    key={type.id}
                    onClick={() => handleSelectInvoiceType(type)}
                  >
                    {type.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent>
          <TableLoadingArea loading={loading} rowCount={invoices.length}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>N. comprobante</TableHead>
                  <TableHead>Serie</TableHead>
                  
                  <TableHead>Total</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableStatusRow
                  loading={loading}
                  rowCount={invoices.length}
                  colSpan={7}
                  skeletonRows={5}
                  skeleton={
                    <>
                      <SkeletonCell className="w-10" />
                      <SkeletonCell />
                      <SkeletonCell />
                      <SkeletonCell />
                      <SkeletonCell className="w-16" />
                      <SkeletonCell />
                      <SkeletonCell variant="actions" count={4} />
                    </>
                  }
                  empty="No hay comprobantes vinculados a esta orden."
                />
                {invoices.map((inv, index) => {
                  const typeCode = getInvoiceTypeCode(inv);
                  const showEmitAction = typeCode !== "INV" && typeCode !== null && !inv.declared;
                  return (
                    <TableRow key={inv.id}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell>{invoiceTypes.find(t => t.id === inv.invoice_type_id)?.name || "-"}</TableCell>
                      <TableCell>{inv.invoice_number || "-"}</TableCell>
                      <TableCell>{inv.tax_serie || "-"}</TableCell>
                      
                      <TableCell>S/ {inv.total_amount.toFixed(2)}</TableCell>
                      <TableCell>
                        {formatDateDisplay(inv.created_at)}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {inv.declared ? (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Imprimir ticket"
                                disabled={printingId === inv.id}
                                onClick={() => printInvoice(inv.id)}
                              >
                                {printingId === inv.id
                                  ? <Loader2 className="h-4 w-4 animate-spin" />
                                  : <Printer className="h-4 w-4" />}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Ver comprobante"
                                onClick={() => window.open(`/invoices/edit/${inv.id}`, "_blank")}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              {inv.pdf_url && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  title="Ver PDF"
                                  onClick={() => window.open(inv.pdf_url!, "_blank")}
                                >
                                  <FileText className="h-4 w-4" />
                                </Button>
                              )}
                              {inv.xml_url && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  title="Descargar XML"
                                  onClick={() => {
                                    const link = document.createElement("a");
                                    link.href = inv.xml_url!;
                                    link.download = `comprobante-${inv.invoice_number || inv.id}.xml`;
                                    link.click();
                                  }}
                                >
                                  <Code className="h-4 w-4" />
                                </Button>
                              )}
                            </>
                          ) : showEmitAction ? (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Emitir a SUNAT"
                                onClick={() => setPendingEmitInvoice(inv)}
                              >
                                <ArrowUp className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Ver comprobante"
                                onClick={() => window.open(`/invoices/edit/${inv.id}`, "_blank")}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </>
                          ) : typeCode === "INV" ? (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Ver comprobante"
                                onClick={() => {
                                  window.open(`/invoices/edit/${inv.id}`, "_blank");
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Imprimir ticket"
                                disabled={printingId === inv.id}
                                onClick={() => printInvoice(inv.id)}
                              >
                                {printingId === inv.id
                                  ? <Loader2 className="h-4 w-4 animate-spin" />
                                  : <Printer className="h-4 w-4" />}
                              </Button>
                            </>
                          ) : (
                            "-"
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableLoadingArea>
        </CardContent>
      </Card>

      {/* Confirm create invoice */}
      <AlertDialog open={!!pendingInvoiceType} onOpenChange={(alertOpen) => {
        if (!alertOpen) {
          setPendingInvoiceType(null);
          setPendingValidation(null);
        }
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar creación de comprobante</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de crear un(a) <strong>{pendingInvoiceType?.name}</strong> con la información actual de esta venta?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={creating}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={creating}
              onClick={() => {
                if (pendingInvoiceType) {
                  handleCreateInvoice(pendingInvoiceType).then(() => {
                    setPendingInvoiceType(null);
                    setPendingValidation(null);
                  });
                }
              }}
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm emit invoice to SUNAT */}
      <AlertDialog open={!!pendingEmitInvoice} onOpenChange={(alertOpen) => {
        if (!alertOpen) {
          setPendingEmitInvoice(null);
        }
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar emisión a SUNAT</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de emitir este comprobante a la SUNAT? Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={emitting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={emitting}
              onClick={() => {
                if (pendingEmitInvoice) {
                  handleEmitInvoice(pendingEmitInvoice);
                }
              }}
            >
              {emitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Emitir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal de datos para Guía de Remisión */}
      <GuiaRemisionModal
        open={guiaModalOpen}
        onOpenChange={(v) => {
          setGuiaModalOpen(v);
          if (!v) setPendingGuiaInvoiceType(null);
        }}
        orderId={orderId}
        onConfirm={handleCreateGuia}
      />

    </div>
  );
}
