import type { PriceList, Warehouse } from '@/types';
import type { ProductVariation, VariationAttribute } from '../types/AddProduct.types';

/** Identidad de una variación: sus atributos, sin importar el orden. */
export const variationKey = (attributes: VariationAttribute[]): string =>
  attributes.map(a => `${a.term_group_id}:${a.term_id}`).sort().join('|');

/** Grupos de atributos con al menos un valor marcado. */
export const activeTermGroups = (selectedTerms: Record<number, number[]>): number[] =>
  Object.keys(selectedTerms).map(Number).filter(id => selectedTerms[id]?.length > 0);

export const variationUnits = (variation: ProductVariation): number =>
  variation.stock.reduce((total, s) => total + (Number(s.stock) || 0), 0);

const combine = (groups: number[], selectedTerms: Record<number, number[]>): VariationAttribute[][] =>
  groups.reduce<VariationAttribute[][]>(
    (combos, groupId) =>
      combos.flatMap(combo =>
        selectedTerms[groupId].map(termId => [...combo, { term_group_id: groupId, term_id: termId }])
      ),
    [[]]
  );

interface MergeParams {
  current: ProductVariation[];
  selectedTerms: Record<number, number[]>;
  priceLists: PriceList[];
  warehouses: Warehouse[];
  /** Variaciones que salieron en esta edición, por clave: vuelven con sus datos. */
  removed?: ReadonlyMap<string, ProductVariation>;
}

/**
 * Ajusta las variaciones a los atributos marcados sin tocar las que siguen
 * valiendo: conservan id, precio, stock y fotos. Solo se crean las que llevan un
 * valor recién marcado; una combinación que ya le faltaba al producto no se inventa.
 *
 * Al sumar o quitar un atributo entero (Negro → Negro - S) todas cambian: heredan
 * precio y fotos de la equivalente, pero no el stock, que no se sabe repartir.
 */
export const mergeVariations = ({
  current,
  selectedTerms,
  priceLists,
  warehouses,
  removed,
}: MergeParams): ProductVariation[] => {
  const currentAttributes = current.flatMap(v => v.attributes);
  const knownTerms = new Set(currentAttributes.map(a => a.term_id));
  // term_group_id 0 = valor que ya no está en el catálogo (ver el adapter).
  const knownGroups = [...new Set(currentAttributes.map(a => a.term_group_id).filter(id => id > 0))];

  const active = activeTermGroups(selectedTerms);
  if (active.length === 0) return [];
  // Mismo orden que las existentes, para que las etiquetas se lean igual.
  const groups = [
    ...knownGroups.filter(id => active.includes(id)),
    ...active.filter(id => !knownGroups.includes(id)),
  ];
  const groupAdded = groups.some(id => !knownGroups.includes(id));
  const groupsChanged = groupAdded || knownGroups.some(id => !active.includes(id));

  const kept = groupAdded
    ? []
    : current.filter(v =>
        v.attributes.length > 0 &&
        v.attributes.every(a => a.term_group_id === 0 || selectedTerms[a.term_group_id]?.includes(a.term_id))
      );
  const keptByKey = new Map(kept.map(v => [variationKey(v.attributes), v]));

  const equivalent = (attributes: VariationAttribute[]) => {
    const terms = new Set(attributes.map(a => a.term_id));
    return current.find(v => {
      const shared = v.attributes.filter(a => terms.has(a.term_id)).length;
      return shared === Math.min(v.attributes.length, attributes.length);
    });
  };

  const result: ProductVariation[] = [];
  for (const attributes of combine(groups, selectedTerms)) {
    const key = variationKey(attributes);
    const existing = keptByKey.get(key) ?? removed?.get(key);
    if (existing) {
      result.push(existing);
      keptByKey.delete(key);
      continue;
    }
    if (!groupsChanged && attributes.every(a => knownTerms.has(a.term_id))) continue;

    const source = groupsChanged ? equivalent(attributes) : undefined;
    result.push({
      id: `variation-${key}`,
      attributes,
      prices: source
        ? source.prices.map(p => ({ ...p }))
        : priceLists.map(pl => ({ price_list_id: pl.id, price: 0, sale_price: undefined })),
      stock: warehouses.map(w => ({ warehouse_id: w.id, stock: undefined, hadInitialValue: false })),
      selectedImages: source ? [...source.selectedImages] : [],
    });
  }

  // Las que siguen valiendo pero no salen de las combinaciones (les falta un
  // atributo, o tienen un valor retirado del catálogo).
  return [...keptByKey.values(), ...result];
};
