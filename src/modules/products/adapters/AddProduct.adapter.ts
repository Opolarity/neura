import { variationKey } from '../utils/variations';
import type { 
  ProductFormDataResponse, 
  ProductDetailsResponse,
  ProductImage,
  ProductVariation,
  CreateProductRequest,
  UpdateProductRequest,
  ProductTag,
  ProductBrand,
  WholesalePromo,
} from '../types/AddProduct.types';
import type { Category, TermGroup, Term, PriceList, Warehouse, VariationPrice, VariationStock, StockType } from '@/types';
import { getTodayDate, toLimaDateInput, limaIsoToDateTimeLocal } from "@/shared/utils/date";

// Producto sin franja mayorista: texto vacío y los colores por defecto del form.
export const EMPTY_WHOLESALE_PROMO: WholesalePromo = {
  text: '',
  bgColor: '#ffffff',
  textColor: '#000000',
};

export const AddProductAdapter = {
  /**
   * Adapta la respuesta del formulario a los tipos del frontend
   */
  adaptFormData(data: ProductFormDataResponse): {
    categories: Category[];
    termGroups: TermGroup[];
    terms: Term[];
    priceLists: PriceList[];
    warehouses: Warehouse[];
    stockTypes: StockType[];
    channels: { id: number; name: string; code: string }[];
    tags: ProductTag[];
    brands: ProductBrand[];
  } {
    return {
      categories: (data.categories || []).filter((category) => category.name.trim() !== ''),
      termGroups: data.termGroups || [],
      terms: data.terms || [],
      priceLists: data.priceLists || [],
      warehouses: (data.warehouses || []).map((w: any) => ({ 
        id: w.id, 
        name: String(w.name),
        country_id: w.country_id ?? 0,
        state_id: w.state_id ?? 0,
        city_id: w.city_id ?? 0,
        neighborhood_id: w.neighborhood_id ?? 0,
        address: w.address ?? "",
        address_reference: w.address_reference ?? "",
        web: w.web ?? false,
        is_active: w.is_active ?? true,
      })),
      stockTypes: (data.stockTypes || []).map((st: any) => ({
        id: st.id,
        code: st.code,
        name: st.name
      })),
      channels: (data.channels || []).map((ch: any) => ({
        id: ch.id,
        name: ch.name,
        code: ch.code
      })),
      // El backend ya devuelve etiquetas y marcas separadas por `type`.
      tags: (data.tags || []).map((t: any) => ({
        id: t.id,
        name: t.name,
        code: t.code,
        type: t.type
      })),
      brands: (data.brands || []).map((b: any) => ({
        id: b.id,
        name: b.name,
        code: b.code,
        type: b.type
      }))
    };
  },

  /**
   * Adapta los detalles del producto para edición
   */
  adaptProductDetails(
    data: ProductDetailsResponse,
    terms: Term[],
    priceLists: PriceList[],
    warehouses: Warehouse[]
  ): {
    product: {
      title: string;
      shortDescription: string;
      promotionalText: string;
      promotionalBgColor: string;
      promotionalTextColor: string;
      wholesalePromo: WholesalePromo;
      sizesImageUrl: string | null;
      sizesRefImageUrl: string | null;
      sizesMobileImageUrl: string | null;
      description: string;
      isVariable: boolean;
      isActive: boolean;
      isWeb: boolean;
      createdAt: string;
      // Formato datetime-local ("YYYY-MM-DDTHH:mm") en hora Lima, o "" si no hay.
      exhibitionFrom: string;
      exhibitionTo: string;
    };
    categories: number[];
    channels: number[];
    tags: number[];
    brands: number[];
    images: ProductImage[];
    variations: ProductVariation[];
    variationSkus: Record<string, string>;
    selectedTerms: Record<number, number[]>;
  } {
    const product = {
      title: data.product.title,
      shortDescription: data.product.short_description || '',
      promotionalText: data.product.promotional_text || '',
      promotionalBgColor: data.product.promotional_bg_color || '#ffffff',
      promotionalTextColor: data.product.promotional_text_color || '#000000',
      wholesalePromo: {
        text: data.product.wholesale_promotional_text || '',
        bgColor: data.product.wholesale_promotional_bg_color || '#ffffff',
        textColor: data.product.wholesale_promotional_text_color || '#000000',
      },
      sizesImageUrl: data.product.sizes_image_url || null,
      sizesRefImageUrl: data.product.sizes_ref_image_url || null,
      sizesMobileImageUrl: data.product.sizes_mobile_image_url || null,
      description: data.product.description || '',
      isVariable: data.product.is_variable,
      isActive: data.product.active,
      isWeb: data.product.web,
      createdAt: data.product.created_at
        ? toLimaDateInput(new Date(data.product.created_at))
        : getTodayDate(),
      exhibitionFrom: limaIsoToDateTimeLocal(data.product.exhibition_start_date),
      exhibitionTo: limaIsoToDateTimeLocal(data.product.exhibition_end_date),
    };

    const categories = data.categories || [];

    const images: ProductImage[] = (data.images || []).map((img, index) => ({
      file: new File([], 'existing'),
      preview: img.image_url,
      id: `existing-${img.id}`,
      order: img.image_order || index
    }));

    const variationSkus: Record<string, string> = {};
    const collectedTerms: Record<number, number[]> = {};

    const variations: ProductVariation[] = (data.variations || []).map((variation) => {
      const varId = `db-${variation.id}`;
      
      if (variation.sku) {
        variationSkus[varId] = variation.sku;
      }

      const attributes = (variation.terms || []).map((termId: number) => {
        const term = terms.find(t => t.id === termId);
        
        // Collect terms for selectedTerms state
        if (term && data.product.is_variable) {
          if (!collectedTerms[term.term_group_id]) {
            collectedTerms[term.term_group_id] = [];
          }
          if (!collectedTerms[term.term_group_id].includes(termId)) {
            collectedTerms[term.term_group_id].push(termId);
          }
        }

        return {
          term_group_id: term?.term_group_id || 0,
          term_id: termId
        };
      });

      // Map prices ensuring all price lists are represented
      const prices: VariationPrice[] = priceLists.map(pl => {
        const existingPrice = (variation.prices || []).find(p => p.price_list_id === pl.id);
        return {
          price_list_id: pl.id,
          price: existingPrice?.price !== null ? Number(existingPrice?.price) : undefined,
          sale_price: existingPrice?.sale_price !== null ? Number(existingPrice?.sale_price) : undefined
        };
      });

      // Map stock ensuring all warehouses are represented (grouped by stock_type_id)
      const stock: VariationStock[] = (variation.stock || []).map((s: any) => ({
        warehouse_id: s.warehouse_id,
        stock: s.stock !== null && s.stock !== undefined ? Number(s.stock) : undefined,
        stock_type_id: s.stock_type_id,
        hadInitialValue: true
      }));

      const selectedImages = (variation.images || []).map((imgId: number) => `existing-${imgId}`);

      return {
        id: varId,
        attributes,
        prices,
        stock,
        selectedImages
      };
    });

    return {
      product,
      categories,
      channels: data.channels || [],
      tags: data.tags || [],
      brands: data.brands || [],
      images,
      variations,
      variationSkus,
      selectedTerms: collectedTerms
    };
  },

  /**
   * Prepara los datos para crear un producto
   */
  prepareCreateRequest(
    productName: string,
    shortDescription: string,
    promotionalText: string,
    promotionalBgColor: string,
    promotionalTextColor: string,
    sizesImageUrl: string | null,
    sizesRefImageUrl: string | null,
    sizesMobileImageUrl: string | null,
    description: string,
    isVariable: boolean,
    isActive: boolean,
    isWeb: boolean,
    selectedCategories: number[],
    selectedChannels: number[],
    productImages: ProductImage[],
    variations: ProductVariation[],
    createdAt?: string,
    selectedTags: number[] = [],
    selectedBrands: number[] = [],
    exhibitionStartDate: string | null = null,
    exhibitionEndDate: string | null = null,
    wholesalePromo: WholesalePromo = EMPTY_WHOLESALE_PROMO
  ): CreateProductRequest {
    const sortedImages = [...productImages].sort((a, b) => a.order - b.order);

    const imageRefs = sortedImages.map(image => ({
      id: image.id,
      path: image.id,
      order: image.order
    }));

    const sanitizedVariations = this.sanitizeVariations(variations, isVariable);

    return {
      productName,
      shortDescription,
      promotionalText,
      promotionalBgColor,
      promotionalTextColor,
      wholesalePromotionalText: wholesalePromo.text,
      wholesalePromotionalBgColor: wholesalePromo.bgColor,
      wholesalePromotionalTextColor: wholesalePromo.textColor,
      sizesImageUrl,
      sizesRefImageUrl,
      sizesMobileImageUrl,
      description,
      isVariable,
      isActive,
      isWeb,
      selectedCategories,
      selectedChannels,
      selectedTags,
      selectedBrands,
      productImages: imageRefs,
      variations: sanitizedVariations,
      createdAt,
      exhibitionStartDate,
      exhibitionEndDate,
    };
  },

  /**
   * Prepara los datos para actualizar un producto
   */
  prepareUpdateRequest(
    productId: number,
    productName: string,
    shortDescription: string,
    promotionalText: string,
    promotionalBgColor: string,
    promotionalTextColor: string,
    sizesImageUrl: string | null,
    sizesRefImageUrl: string | null,
    sizesMobileImageUrl: string | null,
    description: string,
    isVariable: boolean,
    isActive: boolean,
    isWeb: boolean,
    originalIsVariable: boolean,
    selectedCategories: number[],
    selectedChannels: number[],
    productImages: ProductImage[],
    variations: ProductVariation[],
    createdAt?: string,
    selectedTags: number[] = [],
    selectedBrands: number[] = [],
    exhibitionStartDate: string | null = null,
    exhibitionEndDate: string | null = null,
    wholesalePromo: WholesalePromo = EMPTY_WHOLESALE_PROMO
  ): UpdateProductRequest {
    const imageRefs = productImages.map(img => ({
      id: img.id,
      path: img.id.startsWith('existing-') ? img.preview : img.id,
      order: img.order
    }));

    const sanitizedVariations = this.sanitizeVariations(variations, isVariable);

    return {
      productId,
      productName,
      shortDescription,
      promotionalText,
      promotionalBgColor,
      promotionalTextColor,
      wholesalePromotionalText: wholesalePromo.text,
      wholesalePromotionalBgColor: wholesalePromo.bgColor,
      wholesalePromotionalTextColor: wholesalePromo.textColor,
      sizesImageUrl,
      sizesRefImageUrl,
      sizesMobileImageUrl,
      description,
      isVariable,
      isActive,
      isWeb,
      originalIsVariable,
      selectedCategories,
      selectedChannels,
      selectedTags,
      selectedBrands,
      productImages: imageRefs,
      variations: sanitizedVariations,
      // El backend empareja por atributos: actualiza las que existen y crea solo
      // las nuevas. En true las desactiva todas y pierden SKU y stock.
      resetVariations: false,
      createdAt,
      exhibitionStartDate,
      exhibitionEndDate,
    };
  },

  /**
   * Sanitiza las variaciones eliminando duplicados y normalizando valores
   */
  sanitizeVariations(variations: ProductVariation[], isVariable: boolean) {
    const seen = new Set<string>();
    
    const base = isVariable 
      ? variations.filter(v => v.attributes.length > 0) 
      : variations.slice(0, 1);

    return base
      .filter(v => {
        const key = variationKey(v.attributes);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map(v => ({
        ...v,
        prices: v.prices.map(p => ({
          ...p,
          price: Number(p.price) || 0,
          sale_price: (p.sale_price === null || p.sale_price === undefined || Number(p.sale_price) === 0) 
            ? null 
            : Number(p.sale_price),
        })),
        // Solo enviar almacenes que tienen stock definido (filtrar undefined/null)
        stock: v.stock
          .filter(s => s.stock !== undefined && s.stock !== null)
          .map(s => ({ 
            warehouse_id: s.warehouse_id, 
            stock: Number(s.stock),
            stock_type_id: s.stock_type_id
          })),
      }));
  }
};
