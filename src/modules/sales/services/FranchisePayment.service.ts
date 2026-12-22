import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export interface FranchisePaymentItem {
  order_product_id: number;
  quantity: number;
}

export interface RegisterFranchisePaymentParams {
  items: FranchisePaymentItem[];
  paymentMethodId: number;
  businessAccountId: number;
  /** YYYY-MM-DD, día del pago en Lima. */
  paymentDate: string;
  voucherUrls: string[];
  /** Una por formulario abierto: reenviar el mismo pago no lo duplica. */
  requestKey: string;
}

export interface RegisterFranchisePaymentResult {
  already_registered: boolean;
  request_id: number;
  movement_code?: string;
  total_amount?: number;
  franchise_name?: string;
  units?: number;
}

/** Sube la foto del pago al mismo lugar que los comprobantes de las ventas. */
export const uploadFranchisePaymentVoucher = async (
  tenantReference: string,
  requestKey: string,
  file: File,
  index: number,
): Promise<string> => {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `sale-vouchers/franchise-payments/${tenantReference}/${requestKey}-${index}.${ext}`;
  const { error } = await supabase.storage.from("sales").upload(path, file, { upsert: true });
  if (error) throw error;
  return supabase.storage.from("sales").getPublicUrl(path).data.publicUrl;
};

/**
 * Registra lo que pagó un franquiciado sin Neura: esas unidades quedan
 * vendidas y pagadas (sp_register_franchise_payment_without_neura).
 */
export const registerFranchisePaymentApi = async (
  params: RegisterFranchisePaymentParams,
): Promise<RegisterFranchisePaymentResult> => {
  const { data, error } = await supabase.rpc("sp_register_franchise_payment_without_neura", {
    p_items: params.items as unknown as Json,
    p_payment_method_id: params.paymentMethodId,
    p_business_account_id: params.businessAccountId,
    p_payment_date: params.paymentDate,
    p_voucher_urls: params.voucherUrls,
    p_request_key: params.requestKey,
  });
  if (error) throw error;
  return data as unknown as RegisterFranchisePaymentResult;
};
