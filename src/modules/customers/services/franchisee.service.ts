import { supabase } from "@/integrations/supabase/client";
import { invokeFunction } from "@/integrations/supabase/invokeFunction";
import { lookupDocument, searchClientByDocument } from "@/modules/sales/services";
import type {
  CreateFranchiseePayload,
  CreateFranchiseeResponse,
  FranchiseeDocumentMatch,
  FranchiseeDocumentType,
} from "../types/franchisee.types";

export const getFranchiseeDocumentTypesApi = async (): Promise<FranchiseeDocumentType[]> => {
  const { data, error } = await supabase
    .from("document_types")
    .select("id, name, code, min_length, max_length")
    // 0 es el documento vacío de las compras anónimas.
    .neq("id", 0)
    .order("id");
  if (error) throw error;
  return (data ?? []).map((type) => ({
    id: type.id,
    name: type.name,
    code: type.code ?? "",
    minLength: Number(type.min_length ?? 1),
    maxLength: Number(type.max_length ?? 20),
  }));
};

/** Busca el documento entre los clientes y, si no está, en RENIEC/SUNAT. */
export const findFranchiseeDocumentApi = async (
  documentType: FranchiseeDocumentType,
  documentNumber: string,
): Promise<FranchiseeDocumentMatch> => {
  const account = await searchClientByDocument(documentType.id, documentNumber);
  if (account) {
    return {
      kind: "existing",
      fullName: [account.name, account.middle_name, account.last_name, account.last_name2]
        .filter(Boolean)
        .join(" "),
      email: account.email ?? "",
      tenantReference: account.tenant_reference?.trim() || null,
      withoutNeura: account.franchise_without_neura === true,
    };
  }

  const empty: FranchiseeDocumentMatch = { kind: "new", name: "", lastName: "", lastName2: "" };
  if (documentType.code !== "DNI" && documentType.code !== "RUC") return empty;

  try {
    const result = await lookupDocument(documentType.code, documentNumber);
    if (!result?.found) return empty;
    if (documentType.code === "RUC") {
      return { ...empty, name: result.razonSocial || result.nombres || "" };
    }
    return {
      kind: "new",
      name: result.nombres || "",
      lastName: result.apellidoPaterno || "",
      lastName2: result.apellidoMaterno || "",
    };
  } catch (error) {
    // Solo sirve para autocompletar: si falla, los nombres se escriben a mano.
    console.error("document-lookup:", error);
    return empty;
  }
};

export const createFranchiseeApi = async (payload: CreateFranchiseePayload) => {
  const response = await invokeFunction<CreateFranchiseeResponse>("create-franchisee", {
    method: "POST",
    body: payload,
  });
  return response.data;
};
