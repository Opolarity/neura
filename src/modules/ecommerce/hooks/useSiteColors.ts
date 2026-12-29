import { useEffect, useState } from "react";
import { toast } from "@/shared/hooks/use-toast";
import { toastError } from "@/shared/utils/toastError";
import {
  getParameters,
  saveParameters,
} from "@/modules/settings/services/Parameters.service";

/** Los parámetros de color de la tienda. Los lee el ecommerce (lib/site-theme.ts). */
export const SITE_COLOR_KEYS = ["SitePrimaryColor", "SiteSecondaryColor"] as const;

export type SiteColorKey = (typeof SITE_COLOR_KEYS)[number];
export type SiteColors = Record<SiteColorKey, string>;

const EMPTY: SiteColors = { SitePrimaryColor: "", SiteSecondaryColor: "" };

/** El campo acepta "#abc"; la tienda y la edge function solo "#aabbcc". */
export const toFullHex = (color: string) =>
  /^#[0-9a-f]{3}$/i.test(color) ? color.replace(/[0-9a-f]/gi, "$&$&") : color;

/**
 * Estado del popup «Colores de la web». Un valor vacío es "sin color propio":
 * la tienda usa el suyo por defecto.
 */
export const useSiteColors = (isOpen: boolean, onSaved: () => void) => {
  const [saved, setSaved] = useState<SiteColors>(EMPTY);
  const [colors, setColors] = useState<SiteColors>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Se relee en cada apertura: pudo cambiarlos otra persona.
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    getParameters([...SITE_COLOR_KEYS])
      .then((values) => {
        if (!active) return;
        const current: SiteColors = {
          SitePrimaryColor: values.SitePrimaryColor.trim(),
          SiteSecondaryColor: values.SiteSecondaryColor.trim(),
        };
        setSaved(current);
        setColors(current);
      })
      .catch((error) => {
        if (active) toastError(error, "No se pudieron cargar los colores de la web");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  const changedKeys = SITE_COLOR_KEYS.filter(
    (key) => toFullHex(colors[key]).toLowerCase() !== saved[key].toLowerCase(),
  );

  const setColor = (key: SiteColorKey, value: string) =>
    setColors((prev) => ({ ...prev, [key]: value }));

  const reset = () => setColors(EMPTY);

  const save = async () => {
    setSaving(true);
    try {
      await saveParameters(
        Object.fromEntries(changedKeys.map((key) => [key, toFullHex(colors[key])])),
      );
      toast({
        title: "Colores guardados",
        description: "La web los mostrará en unos 5 minutos.",
        variant: "success",
      });
      onSaved();
    } catch (error) {
      toastError(error, "No se pudieron guardar los colores de la web");
    } finally {
      setSaving(false);
    }
  };

  return {
    colors,
    loading,
    saving,
    hasChanges: changedKeys.length > 0,
    hasCustomColors: SITE_COLOR_KEYS.some((key) => colors[key] !== ""),
    setColor,
    reset,
    save,
  };
};
