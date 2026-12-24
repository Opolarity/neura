export interface Order {
    id: number;
    document_number: string;
    customer_name: string;
    customer_lastname: string;
    total: number;
    created_at: string;
    document_type: number;
    shipping_cost: number | null;
}

/** Pedido del pop-up «Nuevo cambio o devolución» (get-return-order-and-return). */
export interface ReturnableOrder {
    id: number;
    date: string | null;
    created_at?: string | null;
    customer_name: string | null;
    customer_lastname?: string | null;
    document_number: string | null;
    total: number;
    status_code: string | null;
    situation_name: string | null;
    sold_units: number;
    /** Unidades de la venta que aún se pueden devolver. */
    pending_units: number;
    is_delivered: boolean;
    has_total: boolean;
    has_partial: boolean;
    has_exchange: boolean;
    has_open_return: boolean;
    /** Aun devolviendo todo lo de la venta, el cliente se queda con algo recibido en un cambio. */
    leaves_exchanged: boolean;
    /** Cambios con productos que el cliente todavía tiene. */
    exchanges: Array<{ return_id: number; units: number; products: string }>;
}

export interface OrderProduct {
    id: number;
    product_variation_id: number;
    quantity: number;
    /** Lo que queda por devolver. */
    pending_quantity?: number;
    product_price: number;
    product_discount: number;
    product_name?: string;
    sku?: string;
    terms?: Array<{ term_id: number; term_name: string; term_group: string; term_group_id: number }>;
    variations?: {
        sku: string;
        products: {
            title: string;
        };
    };
}

export interface ReturnProduct {
    product_variation_id: number;
    quantity: number;
    product_name: string;
    sku: string;
    variation_name?: string;
    price: number;
    output: boolean;
    maxQuantity?: number;
}

export interface ExchangeProduct {
    variation_id: number;
    product_name: string;
    variation_name: string;
    sku: string;
    quantity: number;
    price: number;
    discount: number;
    linked_return_index: number | null;
    imageUrl?: string;
    stock?: number;
    stock_type_id?: number;
}

export interface ReturnType {
    id: number;
    name: string;
    code: string;
}

export interface Situation {
    id: number;
    name: string;
    code: string;
    status_id: number;
    statuses?: {
        id: number;
        name: string;
        code: string;
    };
}

export interface ReturnItem {
    id: number;
    order_id: number;
    customer_document_number: string;
    customer_name?: string;
    customer_lastname?: string;
    reason: string | null;
    shipping_return: boolean;
    total_refund_amount: number | null;
    total_exchange_difference: number | null;
    created_at: string;
    statuses?: {
        name: string;
    };
    situations?: {
        name: string;
        code?: string;
    };
    types?: {
        name: string;
        code?: string;
    };
    return_type_id?: number;
    customer_document_type_id?: number | null;
    situation_id?: number;
    status?: {
        code: string;
    };
    // Devolución del franquiciado (F-T<tenant>-<id>); null en las propias.
    code?: string | null;
}

export interface SearchProduct {
    sku: string;
    stock: number;
    terms: Array<{ id: number; name: string }>;
    prices: Array<{ price: number; sale_price: number | null; price_list_id: number }>;
    imageUrl: string;
    productId: number;
    variationId: number;
    productTitle: string;
}

export interface ProductSearchPagination {
    page: number;
    size: number;
    total: number;
}

export interface DocumentProductTerm {
    term_id: number;
    term_name: string;
    term_group: string;
    term_group_id: number;
}

export interface DocumentProductItem {
    id: number;
    sku: string;
    terms: DocumentProductTerm[];
    total: number;
    quantity: number;
    unit_price: number;
    product_name: string;
    product_price: number;
    product_discount: number;
    product_variation_id: number;
}

export interface DocumentOrderSituation {
    id: number;
    code: string;
    name: string;
    module_id: number;
    status_code: string;
    status_name: string;
}

/** Lo pagado (neto de reembolsos) y lo que vale hoy el pedido, según `fn_order_refund_base`. */
export interface RefundBase {
    paid: number;
    value: number;
}

export interface DocumentHeader {
    total: number;
    refund_base?: RefundBase | null;
    /** Solo al pedirlo por pedido: qué queda por devolver y qué no se puede. */
    return_summary?: Pick<
        ReturnableOrder,
        | "sold_units" | "pending_units" | "is_delivered" | "has_total" | "has_partial"
        | "has_exchange" | "has_open_return" | "leaves_exchanged" | "exchanges"
    > | null;
    discount: number;
    order_id: number;
    subtotal: number;
    customer_name: string;
    document_type: number;
    shipping_cost: number;
    order_situation: DocumentOrderSituation | null;
    order_situation_id: number | null;
    order_situation_name: string | null,
    customer_document_number: string;
}

export interface DocumentProducts {
    header: DocumentHeader;
    products: DocumentProductItem[];
}

export interface ReturnPayment {
    id: string;
    paymentMethodId: string;
    amount: string;
    /** Solo si el método no tiene cuenta fija. */
    businessAccountId?: string;
    voucherFile?: File;
    voucherPreview?: string;
    voucherUrl?: string;
}

/** Pago que ya está en la base. No se edita ni se vuelve a enviar. */
export interface SavedReturnPayment {
    id: number;
    paymentMethodId: string;
    businessAccountId: string;
    /** Con signo: positivo si entró dinero, negativo si salió. */
    amount: number;
    voucherUrl?: string;
}

/**
 * Hacia dónde va el dinero que falta mover: "collect" si el cliente paga,
 * "refund" si se le devuelve, "none" si no hay nada pendiente.
 */
export type PaymentDirection = "collect" | "refund" | "none";

/** Formato que esperan sp_create_return y sp_update_return. */
export interface ReturnPaymentPayload {
    payment_method_id: number;
    amount: number;
    business_account_id: number | null;
    voucher_url: string | null;
}

export interface PaymentMethodOption {
    id: number;
    name: string;
    business_account_id: number | null;
}

export interface BusinessAccountOption {
    id: number;
    name: string;
}
