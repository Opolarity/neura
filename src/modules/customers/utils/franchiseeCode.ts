/**
 * Código que tendrá el franquiciado: "Ñandú Store Huánuco" -> "nandu-store-huanuco".
 * Es solo la vista previa: el definitivo lo arma sp_create_franchisee_without_neura
 * con la misma regla.
 */
export const franchiseeCodeFrom = (storeName: string): string =>
  storeName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
