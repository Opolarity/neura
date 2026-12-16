/**
 * Código del franquiciado a partir del nombre de la tienda, como en Marcas y
 * Etiquetas pero sin tildes ni símbolos: "Ñandú Store (Huánuco)" ->
 * "nandu-store-huanuco". Conserva un guion final para poder escribirlo a mano;
 * sp_create_franchisee_without_neura aplica la misma regla y lo recorta.
 */
export const franchiseeCodeFrom = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "");

export const trimFranchiseeCode = (code: string): string => code.replace(/-+$/, "");
