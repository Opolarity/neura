// Contrato de la edge function create-franchisee (franquiciado que no usa Neura).

export interface CreateFranchiseePayload {
  document_type_id: number;
  document_number: string;
  name: string;
  last_name: string;
  last_name2: string;
  store_name: string;
  email: string;
}

/** created: cuenta nueva · converted: ya era cliente · marked: ya tenía código de franquiciado. */
export type CreateFranchiseeAction = "created" | "converted" | "marked";

export interface CreateFranchiseeResponse {
  success: boolean;
  data: {
    account_id: number;
    action: CreateFranchiseeAction;
    tenant_reference: string;
    name: string;
    document_number: string;
  };
}

export interface FranchiseeDocumentType {
  id: number;
  name: string;
  code: string;
  minLength: number;
  maxLength: number;
}

/** Lo que se sabe del documento antes de guardar. */
export type FranchiseeDocumentMatch =
  | {
      /** Ya es cliente de Overtake. */
      kind: "existing";
      fullName: string;
      email: string;
      /** Código de franquiciado, si ya lo tiene. */
      tenantReference: string | null;
      withoutNeura: boolean;
    }
  | {
      /** No está registrado; los nombres vienen de RENIEC/SUNAT si los hay. */
      kind: "new";
      name: string;
      lastName: string;
      lastName2: string;
    };
