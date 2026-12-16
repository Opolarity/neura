// Contrato de la edge function create-franchisee (franquiciado que no usa Neura).

export interface CreateFranchiseePayload {
  document_type_id: number;
  document_number: string;
  name: string;
  last_name: string;
  last_name2: string;
  code: string;
  email: string;
  country_id: number | null;
  state_id: number | null;
  city_id: number | null;
  neighborhood_id: number | null;
}

export interface FranchiseeLocation {
  countryId: number | null;
  stateId: number | null;
  cityId: number | null;
  neighborhoodId: number | null;
}

/** created: cuenta nueva · converted: ya era cliente. */
export type CreateFranchiseeAction = "created" | "converted";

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

/** Qué respondió RENIEC/SUNAT. skipped: ese tipo de documento no se consulta. */
export type FranchiseeLookupStatus = "found" | "not_found" | "error" | "skipped";

/** Lo que se sabe del documento antes de guardar. */
export type FranchiseeDocumentMatch =
  | {
      /** Ya es cliente de Overtake. */
      kind: "existing";
      fullName: string;
      /** El de su usuario de la tienda. Solo se muestra: con él inicia sesión. */
      email: string | null;
      /** La que ya tiene guardada, para proponerla en el formulario. */
      location: FranchiseeLocation;
      /** Código de franquiciado. Si lo tiene, ya es franquiciado y no se puede crear. */
      tenantReference: string | null;
      withoutNeura: boolean;
    }
  | {
      /** No está registrado; los nombres vienen de RENIEC/SUNAT si los hay. */
      kind: "new";
      name: string;
      lastName: string;
      lastName2: string;
      lookup: FranchiseeLookupStatus;
    };
