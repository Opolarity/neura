import { supabase } from "@/integrations/supabase/client";
import { invokeFunction } from "@/integrations/supabase/invokeFunction";
import { lookupDocument, searchClientByDocument } from "./index";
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

interface CandidateRow {
  email: string | null;
  country_id: number | null;
  state_id: number | null;
  city_id: number | null;
  neighborhood_id: number | null;
}

/** Correo y ubicación que ya tiene el cliente. */
const getCandidate = async (accountId: number): Promise<CandidateRow | null> => {
  const { data, error } = await supabase.rpc("sp_get_franchisee_candidate", {
    p_account_id: accountId,
  });
  if (error) throw error;
  return data as unknown as CandidateRow | null;
};

/** Busca el documento entre los clientes y, si no está, en RENIEC/SUNAT. */
export const findFranchiseeDocumentApi = async (
  documentType: FranchiseeDocumentType,
  documentNumber: string,
): Promise<FranchiseeDocumentMatch> => {
  const account = await searchClientByDocument(documentType.id, documentNumber);
  if (account) {
    const tenantReference: string | null = account.tenant_reference?.trim() || null;
    // Ya es franquiciado: solo se avisa, no hace falta traer más datos.
    const saved = tenantReference ? null : await getCandidate(account.id);
    return {
      kind: "existing",
      fullName: [account.name, account.middle_name, account.last_name, account.last_name2]
        .filter(Boolean)
        .join(" "),
      email: saved?.email ?? null,
      location: {
        countryId: saved?.country_id ?? null,
        stateId: saved?.state_id ?? null,
        cityId: saved?.city_id ?? null,
        neighborhoodId: saved?.neighborhood_id ?? null,
      },
      tenantReference,
      withoutNeura: account.franchise_without_neura === true,
    };
  }

  const empty = { kind: "new", name: "", lastName: "", lastName2: "" } as const;
  if (documentType.code !== "DNI" && documentType.code !== "RUC") {
    return { ...empty, lookup: "skipped" };
  }

  try {
    const result = await lookupDocument(documentType.code, documentNumber);
    if (!result?.found) return { ...empty, lookup: "not_found" };
    if (documentType.code === "RUC") {
      return { ...empty, name: result.razonSocial || result.nombres || "", lookup: "found" };
    }
    return {
      kind: "new",
      name: result.nombres || "",
      lastName: result.apellidoPaterno || "",
      lastName2: result.apellidoMaterno || "",
      lookup: "found",
    };
  } catch (error) {
    // Solo sirve para autocompletar: si falla, los nombres se escriben a mano.
    console.error("document-lookup:", error);
    return { ...empty, lookup: "error" };
  }
};

export const createFranchiseeApi = async (payload: CreateFranchiseePayload) => {
  const response = await invokeFunction<CreateFranchiseeResponse>("create-franchisee", {
    method: "POST",
    body: payload,
  });
  return response.data;
};
