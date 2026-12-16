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
} from "../types/franchisee.types";
import { franchiseeCodeFrom } from "../utils/franchiseeCode";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_FORM = { name: "", lastName: "", lastName2: "", storeName: "", email: "" };

const SUCCESS_TITLE: Record<CreateFranchiseeAction, string> = {
  created: "Franquiciado creado",
  converted: "El cliente ahora es franquiciado",
  marked: "Franquiciado marcado como sin Neura",
};

type Busy = null | "search" | "save";

/** Estado del diálogo "Nuevo franquiciado" (los que no usan Neura). */
export const useCreateFranchisee = (
  open: boolean,
  onCreated: (documentNumber: string) => void,
) => {
  const [documentTypes, setDocumentTypes] = useState<FranchiseeDocumentType[]>([]);
  const [documentTypeId, setDocumentTypeId] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [match, setMatch] = useState<FranchiseeDocumentMatch | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState<Busy>(null);
  // Si el documento cambia mientras se busca, la respuesta anterior ya no vale.
  const searchId = useRef(0);

  const resetSearch = () => {
    searchId.current += 1;
    setMatch(null);
    setForm(EMPTY_FORM);
    setBusy(null);
  };

  useEffect(() => {
    if (!open) return;
    resetSearch();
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

  const changeField = (field: keyof typeof EMPTY_FORM, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const search = async () => {
    if (!documentType || !documentValid || busy) return;
    const current = ++searchId.current;
    setBusy("search");
    try {
      const found = await findFranchiseeDocumentApi(documentType, documentNumber);
      if (current !== searchId.current) return;
      setMatch(found);
      setForm({
        ...EMPTY_FORM,
        ...(found.kind === "new"
          ? { name: found.name, lastName: found.lastName, lastName2: found.lastName2 }
          : { email: found.email }),
      });
    } catch (error) {
      if (current === searchId.current) toastError(error, "No se pudo buscar el documento");
    } finally {
      if (current === searchId.current) setBusy(null);
    }
  };

  const alreadyDone = match?.kind === "existing" && match.withoutNeura;
  // Ya tiene código: se conserva, no se le pide el nombre de la tienda.
  const currentCode = match?.kind === "existing" ? match.tenantReference : null;
  const code = currentCode ?? franchiseeCodeFrom(form.storeName);
  const email = form.email.trim();
  const namesValid =
    match?.kind === "existing" ||
    (form.name.trim() !== "" && (isCompany || form.lastName.trim() !== ""));
  const canSave =
    busy === null &&
    match !== null &&
    !alreadyDone &&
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
        store_name: form.storeName.trim(),
        email,
      });
      toast({
        title: SUCCESS_TITLE[created.action],
        description: `${created.name} · ${created.tenant_reference}. Ya se le puede vender en consignación.`,
        variant: "success",
      });
      onCreated(created.document_number);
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
    busy,
    isCompany,
    onlyDigits,
    alreadyDone,
    currentCode,
    code,
    canSave,
    changeDocumentType,
    changeDocumentNumber,
    changeField,
    search,
    save,
  };
};
