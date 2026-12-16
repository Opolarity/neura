import { useEffect, useRef, useState } from "react";
import { toast } from "@/shared/hooks/use-toast";
import { toastError } from "@/shared/utils/toastError";
import {
  createFranchiseeApi,
  findFranchiseeDocumentApi,
  getFranchiseeDocumentTypesApi,
} from "../services/franchisee.service";
import type {
  CreateFranchiseeAction,
  FranchiseeDocumentMatch,
  FranchiseeDocumentType,
  FranchiseeLocation,
  FranchiseeLookupStatus,
} from "../types/franchisee.types";
import { franchiseeCodeFrom, trimFranchiseeCode } from "../utils/franchiseeCode";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_FORM = {
  name: "",
  lastName: "",
  lastName2: "",
  storeName: "",
  code: "",
  email: "",
};

/** Lo que admiten los campos de tienda y código. */
const MAX_LENGTH = 60;

const EMPTY_LOCATION: FranchiseeLocation = {
  countryId: null,
  stateId: null,
  cityId: null,
  neighborhoodId: null,
};

/** Nombre de la tienda propuesto: la razón social o los nombres y apellidos. */
const storeNameFrom = (names: { name: string; lastName: string; lastName2: string }) =>
  [names.name, names.lastName, names.lastName2]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ")
    .slice(0, MAX_LENGTH)
    .trim();

const SUCCESS_TITLE: Record<CreateFranchiseeAction, string> = {
  created: "Franquiciado creado",
  converted: "El cliente ahora es franquiciado",
};

/** Los mismos avisos que da Añadir venta al buscar el documento. */
const notifyLookup = (status: FranchiseeLookupStatus, isCompany: boolean) => {
  if (status === "found") {
    toast({
      title: "Datos encontrados",
      description: isCompany
        ? "Se encontraron datos de la empresa en SUNAT"
        : "Se encontraron datos del documento en RENIEC",
      variant: "success",
    });
  } else if (status === "not_found") {
    toast({
      title: "Documento no encontrado",
      description: "No se encontraron datos para este documento. Ingrésalos a mano.",
      variant: "destructive",
    });
  } else if (status === "error") {
    toast({
      title: "Error de consulta",
      description: "No se pudo consultar el documento. Ingresa los datos a mano.",
      variant: "destructive",
    });
  }
};

type Busy = null | "search" | "save";

/** Estado del diálogo "Nuevo franquiciado" (los que no usan Neura). */
export const useCreateFranchisee = (
  open: boolean,
  onCreated: () => void,
) => {
  const [documentTypes, setDocumentTypes] = useState<FranchiseeDocumentType[]>([]);
  const [documentTypeId, setDocumentTypeId] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [match, setMatch] = useState<FranchiseeDocumentMatch | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [location, setLocation] = useState(EMPTY_LOCATION);
  const [busy, setBusy] = useState<Busy>(null);
  // Razón social o nombres -> tienda -> código: cada uno se llena con el anterior
  // hasta que se corrige a mano. Al borrarlo del todo se vuelve a vincular.
  const isStoreEdited = useRef(false);
  const isCodeEdited = useRef(false);
  // Si el documento cambia mientras se busca, la respuesta anterior ya no vale.
  const searchId = useRef(0);

  const resetSearch = () => {
    searchId.current += 1;
    setMatch(null);
    setForm(EMPTY_FORM);
    setLocation(EMPTY_LOCATION);
    isStoreEdited.current = false;
    isCodeEdited.current = false;
    setBusy(null);
  };

  useEffect(() => {
    // También al cerrar: una búsqueda en curso ya no debe avisar nada.
    resetSearch();
    if (!open) return;
    setDocumentNumber("");
    getFranchiseeDocumentTypesApi()
      .then((types) => {
        setDocumentTypes(types);
        setDocumentTypeId(String(types.find((type) => type.code === "RUC")?.id ?? types[0]?.id ?? ""));
      })
      .catch((error) => toastError(error, "No se pudieron cargar los tipos de documento"));
  }, [open]);

  const documentType = documentTypes.find((type) => String(type.id) === documentTypeId);
  const onlyDigits = documentType?.code === "DNI" || documentType?.code === "RUC";
  const isCompany = documentType?.code === "RUC";
  const documentValid =
    documentType !== undefined &&
    documentNumber.length >= documentType.minLength &&
    documentNumber.length <= documentType.maxLength;

  const changeDocumentType = (value: string) => {
    // Dentro de un <form>, el Select de Radix avisa "" al montar sus opciones.
    if (!value) return;
    setDocumentTypeId(value);
    setDocumentNumber("");
    resetSearch();
  };

  const changeDocumentNumber = (value: string) => {
    setDocumentNumber(onlyDigits ? value.replace(/\D/g, "") : value.replace(/\s/g, ""));
    resetSearch();
  };

  /** Pone el nombre de la tienda y, si no se corrigió a mano, su código. */
  const withStoreName = (values: typeof EMPTY_FORM, storeName: string) => ({
    ...values,
    storeName,
    code: isCodeEdited.current
      ? values.code
      : trimFranchiseeCode(franchiseeCodeFrom(storeName).slice(0, MAX_LENGTH)),
  });

  const changeField = (field: keyof typeof EMPTY_FORM, value: string) => {
    if (field === "code") {
      const code = franchiseeCodeFrom(value);
      isCodeEdited.current = code !== "";
      setForm((prev) => ({ ...prev, code }));
      return;
    }
    if (field === "storeName") {
      isStoreEdited.current = value.trim() !== "";
      setForm((prev) => withStoreName(prev, value));
      return;
    }
    const next = { ...form, [field]: value };
    const followsNames = field !== "email" && !isStoreEdited.current;
    setForm(followsNames ? withStoreName(next, storeNameFrom(next)) : next);
  };

  const search = async () => {
    if (!documentType || !documentValid || busy) return;
    const current = ++searchId.current;
    setBusy("search");
    try {
      const found = await findFranchiseeDocumentApi(documentType, documentNumber);
      if (current !== searchId.current) return;
      setMatch(found);
      if (found.kind === "new") {
        const { name, lastName, lastName2 } = found;
        const names = { name, lastName, lastName2 };
        setForm(withStoreName({ ...EMPTY_FORM, ...names }, storeNameFrom(names)));
      } else {
        // Del cliente solo se propone la tienda: sus nombres no se cambian.
        const storeName = storeNameFrom({ name: found.fullName, lastName: "", lastName2: "" });
        setForm(withStoreName(EMPTY_FORM, storeName));
      }
      setLocation(found.kind === "existing" ? found.location : EMPTY_LOCATION);
      if (found.kind === "new") notifyLookup(found.lookup, documentType.code === "RUC");
    } catch (error) {
      if (current === searchId.current) toastError(error, "No se pudo buscar el documento");
    } finally {
      if (current === searchId.current) setBusy(null);
    }
  };

  // Ya es franquiciado, use Neura o no: se avisa y no se puede guardar.
  const currentCode = match?.kind === "existing" ? match.tenantReference : null;
  const code = trimFranchiseeCode(form.code);
  const email = form.email.trim();
  const namesValid =
    match?.kind === "existing" ||
    (form.name.trim() !== "" && (isCompany || form.lastName.trim() !== ""));
  const canSave =
    busy === null &&
    match !== null &&
    currentCode === null &&
    namesValid &&
    code.length >= 3 &&
    (email === "" || EMAIL_RE.test(email));

  const save = async () => {
    if (!canSave || !documentType) return;
    setBusy("save");
    try {
      const created = await createFranchiseeApi({
        document_type_id: documentType.id,
        document_number: documentNumber,
        name: form.name.trim(),
        last_name: form.lastName.trim(),
        last_name2: form.lastName2.trim(),
        code,
        email,
        country_id: location.countryId,
        state_id: location.stateId,
        city_id: location.cityId,
        neighborhood_id: location.neighborhoodId,
      });
      toast({
        title: SUCCESS_TITLE[created.action],
        description: `${created.name} · ${created.tenant_reference}. Ya se le puede vender en consignación.`,
        variant: "success",
      });
      onCreated();
    } catch (error) {
      toastError(error, "No se pudo crear el franquiciado");
    } finally {
      setBusy(null);
    }
  };

  return {
    documentTypes,
    documentTypeId,
    documentType,
    documentNumber,
    documentValid,
    match,
    form,
    location,
    busy,
    isCompany,
    onlyDigits,
    currentCode,
    canSave,
    changeDocumentType,
    changeDocumentNumber,
    changeField,
    changeLocation: setLocation,
    search,
    save,
  };
};
