import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/shared/hooks/use-toast";
import { toastError } from "@/shared/utils/toastError";
import {
  createChatbotTemplateApi,
  deleteChatbotTemplateApi,
  getChatbotTagsApi,
  getChatbotTemplatesApi,
  setChatbotTemplateSaleSolaApi,
  updateChatbotTemplateApi,
} from "../services/crm.service";
import { toChatbotTemplate, toFriendlyText } from "../adapters/chatbotTemplates.adapter";
import {
  EMPTY_TEMPLATE_FILTERS,
  SYSTEM_CREATOR,
  type ChatbotTagApi,
  type ChatbotTemplate,
  type ChatbotTemplateCreateInput,
  type ChatbotTemplateFilters,
  type ChatbotTemplateMeta,
  type ChatbotTemplateOrder,
  type ChatbotTemplateUser,
} from "../types/chatbotTemplates.types";

const time = (date: string | null): number | null => (date ? new Date(date).getTime() : null);

/** Las que no tienen la fecha (p. ej. nunca editadas) van al final en los dos sentidos. */
const compareDates = (a: number | null, b: number | null, dir: 1 | -1): number => {
  if (a == null || b == null) return a === b ? 0 : a == null ? 1 : -1;
  return (a - b) * dir;
};

/** El backend ya las manda por nombre: con fechas iguales se conserva ese orden. */
const sortTemplates = (list: ChatbotTemplate[], order: ChatbotTemplateOrder): ChatbotTemplate[] => {
  if (order === "name") return list;
  const dir = order.endsWith("-asc") ? 1 : -1;
  const dateOf = order.startsWith("created")
    ? (t: ChatbotTemplate) => time(t.createdAt)
    : (t: ChatbotTemplate) => (t.edited ? time(t.updatedAt) : null);
  return [...list].sort((a, b) => compareDates(dateOf(a), dateOf(b), dir));
};

/** Las personas de la lista, sin repetir y por nombre, para las opciones de un filtro. */
const uniqueUsers = (users: ChatbotTemplateUser[]): ChatbotTemplateUser[] =>
  [...new Map(users.map((u) => [u.id, u])).values()].sort((a, b) => a.name.localeCompare(b.name, "es"));

/**
 * Las ~100 plantillas llegan de una sola vez; la búsqueda, los filtros, el
 * orden y la paginación son locales.
 */
export const useChatbotTemplates = (enabled: boolean) => {
  const [templates, setTemplates] = useState<ChatbotTemplate[]>([]);
  const [tags, setTags] = useState<ChatbotTagApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<ChatbotTemplateFilters>(EMPTY_TEMPLATE_FILTERS);
  const [order, setOrder] = useState<ChatbotTemplateOrder>("name");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, tagsRes] = await Promise.all([getChatbotTemplatesApi(), getChatbotTagsApi()]);
      setTemplates((res.data ?? []).map(toChatbotTemplate));
      setTags(tagsRes.data ?? []);
    } catch (error) {
      console.error(error);
      toastError(error, undefined, "Error al cargar las plantillas del chatbot");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) load();
    else setLoading(false);
  }, [enabled, load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const { createdBy } = filters;
    const tag = tags.find((g) => String(g.id) === filters.tag);
    const matches = templates.filter((t) => {
      if (filters.tag === "none" && t.topic != null) return false;
      if (tag && !(tag.is_jev && t.topic === tag.code) && !t.tags.some((n) => n.toLowerCase() === tag.name.toLowerCase())) {
        return false;
      }
      if (createdBy.length > 0 && !createdBy.includes(t.createdBy?.id ?? SYSTEM_CREATOR)) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || toFriendlyText(t.content).toLowerCase().includes(q);
    });
    return sortTemplates(matches, order);
  }, [templates, tags, search, filters, order]);

  const creators = useMemo(
    () => uniqueUsers(templates.flatMap((t) => (t.createdBy ? [t.createdBy] : []))),
    [templates]
  );

  /** Plantillas sin etiqueta principal (filas viejas): solo para ofrecer el filtro si hay. */
  const withoutTopic = useMemo(() => templates.filter((t) => t.topic == null).length, [templates]);

  const rows = useMemo(() => filtered.slice((page - 1) * size, page * size), [filtered, page, size]);

  const onSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const onFiltersChange = (value: ChatbotTemplateFilters) => {
    setFilters(value);
    setPage(1);
  };

  const onOrderChange = (value: ChatbotTemplateOrder) => {
    setOrder(value);
    setPage(1);
  };

  const onPageSizeChange = (value: number) => {
    setSize(value);
    setPage(1);
  };

  /**
   * Devuelve true si se guardó (o no había cambios), para cerrar el editor.
   * `meta` (etiquetas) no va en las especiales.
   */
  const save = async (
    template: ChatbotTemplate,
    content: string,
    meta?: ChatbotTemplateMeta,
    saleSola?: boolean
  ): Promise<boolean> => {
    setSaving(true);
    try {
      const res = await updateChatbotTemplateApi(template.id, content, template.updatedAt, meta);
      // T-922: "Jev puede mandarla sola" va por su propio SP (no aplica a las bloqueadas).
      const cambioSola = !template.locked && saleSola != null && saleSola !== template.saleSola;
      if (cambioSola) await setChatbotTemplateSaleSolaApi(template.id, saleSola);
      if (res.changed || cambioSola) {
        // T-922: el cambio del interruptor se dice siempre, para que no pase desapercibido.
        const sola = !cambioSola ? "" : saleSola ? " Jev ya puede mandarla sola." : " Jev ya no la manda sola.";
        toast({
          title: "Plantilla guardada",
          description: `${res.changed ? "El bot empieza a usar el texto nuevo en menos de un minuto." : "Listo."}${sola}`,
        });
        await load();
      }
      return true;
    } catch (error) {
      console.error(error);
      toastError(error, undefined, "No se pudo guardar la plantilla");
      return false;
    } finally {
      setSaving(false);
    }
  };

  /** T-917. Devuelve true si se creó, para cerrar el editor. */
  const create = async (input: ChatbotTemplateCreateInput): Promise<boolean> => {
    setSaving(true);
    try {
      await createChatbotTemplateApi(input);
      toast({ title: "Plantilla creada", description: "El bot empieza a usarla en menos de un minuto." });
      await load();
      return true;
    } catch (error) {
      console.error(error);
      toastError(error, undefined, "No se pudo crear la plantilla");
      return false;
    } finally {
      setSaving(false);
    }
  };

  /** T-922: cualquiera que no esté bloqueada. Devuelve true si se eliminó, para cerrar la confirmación. */
  const remove = async (template: ChatbotTemplate): Promise<boolean> => {
    setSaving(true);
    try {
      await deleteChatbotTemplateApi(template.id);
      toast({
        title: "Plantilla eliminada",
        description: "El bot deja de usarla en menos de un minuto.",
      });
      await load();
      return true;
    } catch (error) {
      console.error(error);
      toastError(error, undefined, "No se pudo eliminar la plantilla");
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    loading,
    saving,
    rows,
    search,
    onSearchChange,
    tags,
    creators,
    filters,
    onFiltersChange,
    order,
    onOrderChange,
    withoutTopic,
    pagination: { p_page: page, p_size: size, total: filtered.length },
    onPageChange: setPage,
    onPageSizeChange,
    save,
    create,
    remove,
  };
};
