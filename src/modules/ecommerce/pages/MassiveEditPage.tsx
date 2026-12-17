import { Button } from "@/components/ui/button";
import { useRef, useState } from "react";
import type { CategoryOption } from "@/shared/components/category-selector";
import {
  DeselectConfirmDialog,
  SelectedCount,
  useDeselectGuard,
} from "@/shared/components/selection-guard";
import MassiveEditProductsTable from "@/modules/ecommerce/components/MassiveEditProductsTable";
import ProductsFilterModal from "@/modules/products/components/products/ProductsFilterModal";
import { useProducts } from "@/modules/products/hooks/useProducts";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import ProductsFilterBar from "@/modules/products/components/products/ProductsFilterBar";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar";
import {
  updatePromotionalTextApi,
  removePromotionalTextApi,
  type PromoWeb,
  updateSizeImagesApi,
  updateShortDescriptionApi,
  updateSalesChannelsApi,
  updateLargeDescriptionApi,
  updatePromotionalImageApi,
  countProductsWithPromotionalImageApi,
  removePromotionalImageApi,
  updateOtherDescriptionMinApi,
  updateOtherDescriptionMayApi,
  assignMassiveTagsApi,
  unassignMassiveTagsApi,
  assignMassiveBrandsApi,
  type MassiveBrandsMode,
  type MassiveUpdateResult,
} from "@/modules/products/services/products.service";
import AssignTagsModal, {
  type TagMassiveMode,
} from "@/modules/ecommerce/components/AssignTagsModal";
import AssignBrandsModal from "@/modules/ecommerce/components/AssignBrandsModal";
import SiteColorsModal from "@/modules/ecommerce/components/SiteColorsModal";
import PromotionalTextModal from "@/modules/ecommerce/components/PromotionalTextModal";
import SizeImagesModal from "@/modules/ecommerce/components/SizeImagesModal";
import ShortDescriptionModal from "@/modules/ecommerce/components/DescriptionModal";
import SalesChannelsModal from "@/modules/ecommerce/components/SalesChannelsModal";
import OtherDescriptionMinModal from "@/modules/ecommerce/components/OtherDescriptionMinModal";
import OtherDescriptionMayModal from "@/modules/ecommerce/components/OtherDescriptionMayModal";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ChevronDown,
  Plus,
  Tag,
  Tags,
  Bookmark,
  Ruler,
  Image,
  AlignLeft,
  AlignRight,
  Radio,
  ShieldCheck,
  Palette,
} from "lucide-react";
import ShortDescriptionMayModal from "../components/DescriptionMaYModal";
import PromotionalImageModal from "../components/PromotionalImage";
import { ComponentPermission } from "@/shared/components/component-permission";
import { toastError } from "@/shared/utils/toastError";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MassiveEditVariationsTable from "@/modules/ecommerce/components/MassiveEditVariationsTable";
import MinimumStockModal from "@/modules/ecommerce/components/MinimumStockModal";
import { useVariationsMinStock } from "@/modules/ecommerce/hooks/useVariationsMinStock";
import MassiveEditHeader from "@/modules/ecommerce/components/MassiveEditHeader";
import { useHideBrands } from "@/shared/hooks/useHideBrands";


// NOMBRE DE CADA WEB EN LOS AVISOS DE LA FRANJA (S-393)
const PROMO_WEB_NAME: Record<PromoWeb, string> = {
  retail: "web minorista",
  wholesale: "web mayorista",
};

const PromotionalTextPage = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  // WEB CUYA FRANJA EDITA EL MODAL: UNA OPCION DEL MENU POR WEB (S-393)
  const [promoWeb, setPromoWeb] = useState<PromoWeb>("retail");
  const openPromoModal = (web: PromoWeb) => {
    setPromoWeb(web);
    setIsModalOpen(true);
  };
  const [isSizeImagesModalOpen, setIsSizeImagesModalOpen] = useState(false);
  const [isShortDescModalOpen, setIsShortDescModalOpen] = useState(false);
  const [isShortDesMayModalOpen, setIsShortDesMayModalOpen] = useState(false);
  const [isPromotionalImageModal, setIsPromotionalImageModal] = useState(false);
  const [promoWithImageCount, setPromoWithImageCount] = useState<
    number | null
  >(null);
  const [isOtherDescMinModalOpen, setIsOtherDescMinModalOpen] = useState(false);
  const [isOtherDescMayModalOpen, setIsOtherDescMayModalOpen] = useState(false);
  const [isSalesChannelsModalOpen, setIsSalesChannelsModalOpen] =
    useState(false);
  const [isAssignTagsOpen, setIsAssignTagsOpen] = useState(false);
  const [hideBrands] = useHideBrands();
  const [isAssignBrandsOpen, setIsAssignBrandsOpen] = useState(false);
  const [isSiteColorsOpen, setIsSiteColorsOpen] = useState(false);
  // T-596: la pestaña de variaciones trabaja por SKU, así que tiene su propio
  // hook, su propia selección y su propia acción. La de productos no cambia.
  const [isMinimumStockOpen, setIsMinimumStockOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("productos");
  const { toast } = useToast();

  const {
    products,
    selectedCategories,
    setSelectedCategories,
    tags,
    brands,
    loading,
    search,
    pagination,
    isOpenFilterModal,
    filters,
    selectedProducts,
    hasActiveFilters,
    handlePageSizeChange,
    toggleSelectAll,
    toggleProductSelection,
    clearSelection: clearProductSelection,
    onOpenFilterModal,
    onCloseFilterModal,
    onApplyFilter,
    onPageChange,
    onSearchChange,
    onOrderChange,
    reloadProducts,
  } = useProducts();

  const {
    variations,
    defaultMinStock,
    channel: wholesaleChannel,
    selectedCategories: variationCategories,
    setSelectedCategories: setVariationCategories,
    tags: variationTags,
    brands: variationBrands,
    terms,
    loading: loadingVariations,
    search: variationSearch,
    filters: variationFilters,
    pagination: variationPagination,
    isOpenFilterModal: isOpenVariationFilterModal,
    selectedVariations,
    hasActiveFilters: hasActiveVariationFilters,
    onSearchChange: onVariationSearchChange,
    onPageChange: onVariationPageChange,
    onOrderChange: onVariationOrderChange,
    handlePageSizeChange: handleVariationPageSizeChange,
    onOpenFilterModal: onOpenVariationFilterModal,
    onCloseFilterModal: onCloseVariationFilterModal,
    onApplyFilter: onApplyVariationFilter,
    toggleSelectAll: toggleAllVariations,
    toggleVariationSelection,
    clearSelection: clearVariationSelection,
    saveMinStock,
  } = useVariationsMinStock();

  // Buscar, ordenar o filtrar con líneas seleccionadas pide confirmación y
  // deselecciona solo esa pestaña: cada una tiene su propia selección.
  const { guard, dialogProps: deselectDialogProps } = useDeselectGuard();
  const guardProducts = (action: () => void) =>
    guard(selectedProducts.length, clearProductSelection, action);
  const guardVariations = (action: () => void) =>
    guard(selectedVariations.length, clearVariationSelection, action);

  // El modal de filtros entrega las categorías justo antes de onApply: se
  // retienen hasta confirmar para que cancelar no deje los filtros a medias.
  const pendingProductCategories = useRef<CategoryOption[]>([]);
  const pendingVariationCategories = useRef<CategoryOption[]>([]);

  const noSelectionToast = (label: string) => {
    toast({
      title: "Sin productos seleccionados",
      description: `Selecciona al menos un producto para ${label}.`,
      variant: "destructive",
    });
  };

  const plural = (n: number) => `${n} producto${n > 1 ? "s" : ""}`;

  // Un solo texto para etiquetas y marcas: el mensaje depende del resultado
  // (algo cambió o nada), no de cuál de las dos se asigna.
  //   changed: asignaciones agregadas (assign) o quitadas (unassign).
  //   omitted: pares que ya existían (assign) o que no estaban (unassign).
  const toastAssignmentResult = (
    label: "etiquetas" | "marcas",
    mode: "assign" | "unassign",
    changed: number,
    omitted: number,
  ) => {
    const products = selectedProducts.length;
    const tenian = products === 1 ? "tenía" : "tenían";
    const assignments = (n: number) =>
      `${n} asignaci${n === 1 ? "ón" : "ones"}`;
    const Label = label.charAt(0).toUpperCase() + label.slice(1);

    if (changed === 0) {
      toast({
        title: "Sin cambios",
        description:
          mode === "assign"
            ? `${plural(products)} ya ${tenian} esas ${label}.`
            : `${plural(products)} no ${tenian} esas ${label} asignadas.`,
        variant: "info",
      });
      return;
    }

    const verb =
      mode === "assign"
        ? changed === 1 ? "Se agregó" : "Se agregaron"
        : changed === 1 ? "Se quitó" : "Se quitaron";
    const omittedText =
      omitted === 0
        ? ""
        : mode === "assign"
          ? omitted === 1
            ? " 1 ya existía y se omitió."
            : ` ${omitted} ya existían y se omitieron.`
          : omitted === 1
            ? " 1 no estaba asignada y se omitió."
            : ` ${omitted} no estaban asignadas y se omitieron.`;

    toast({
      title: `${Label} ${mode === "assign" ? "asignadas" : "desasignadas"}`,
      description: `${verb} ${assignments(changed)} en ${plural(products)}.${omittedText}`,
      variant: "success",
    });
  };

  // La selección se conserva entre páginas: lo borrado mientras tanto lo
  // omite el backend, y aquí se avisa aparte del resultado.
  const warnSkipped = (
    skippedIds: number[] | undefined,
    singular: string,
    pluralLabel: string,
  ) => {
    const n = skippedIds?.length ?? 0;
    if (n === 0) return;
    toast({
      title:
        n === 1
          ? `Se omitió 1 ${singular}`
          : `Se omitieron ${n} ${pluralLabel}`,
      description: "Ya no existían o fueron eliminados después de seleccionarlos.",
      variant: "warning",
    });
  };

  // Ediciones que escriben directo en products (textos, imágenes, canales):
  // solo tocan los productos activos, avisan de los omitidos y el toast cuenta
  // los que de verdad se guardaron. Si no queda ninguno activo, el service
  // lanza y aquí se muestra; se relanza para que el modal quede abierto.
  const saveOnProducts = async (
    save: () => Promise<MassiveUpdateResult>,
    describe: (updated: number) => string,
    fallback: string,
  ) => {
    try {
      const result = await save();
      warnSkipped(result.skippedProductIds, "producto", "productos");
      toast({
        title: "Guardado exitoso",
        description: describe(result.updated),
        variant: "success",
      });
    } catch (error) {
      toastError(error, fallback);
      throw error;
    }
  };

  const handleSavePromo = async (
    web: PromoWeb,
    promoText: string,
    bgColor: string,
    textColor: string,
  ) => {
    if (selectedProducts.length === 0) {
      noSelectionToast("aplicar el texto promocional");
      return;
    }
    await saveOnProducts(
      () =>
        updatePromotionalTextApi(
          selectedProducts,
          web,
          promoText,
          bgColor,
          textColor,
        ),
      (n) => `Texto promocional de la ${PROMO_WEB_NAME[web]} aplicado a ${plural(n)}.`,
      "No se pudo aplicar el texto promocional",
    );
  };

  const handleRemovePromo = async (web: PromoWeb) => {
    if (selectedProducts.length === 0) {
      noSelectionToast("quitar el texto promocional");
      return;
    }
    await saveOnProducts(
      () => removePromotionalTextApi(selectedProducts, web),
      (n) => `Texto promocional de la ${PROMO_WEB_NAME[web]} quitado en ${plural(n)}.`,
      "No se pudo quitar el texto promocional",
    );
  };

  const handleSaveSizeImages = async (
    sizesImageUrl: string | null,
    sizesRefImageUrl: string | null,
    sizesMobileImageUrl: string | null,
  ) => {
    if (selectedProducts.length === 0) {
      noSelectionToast("actualizar las imágenes de tallas");
      return;
    }
    await saveOnProducts(
      () =>
        updateSizeImagesApi(
          selectedProducts,
          sizesImageUrl,
          sizesRefImageUrl,
          sizesMobileImageUrl,
        ),
      (n) => `Imágenes de tallas actualizadas en ${plural(n)}.`,
      "No se pudieron actualizar las imágenes de tallas",
    );
  };

  const handleSavePromotionalImage = async (
    promotionalImgUrl: string | null,
  ) => {
    if (selectedProducts.length === 0) {
      noSelectionToast("actualizar la imagen promocional");
      return;
    }
    await saveOnProducts(
      () => updatePromotionalImageApi(selectedProducts, promotionalImgUrl),
      (n) => `Imagen promocional actualizada en ${plural(n)}.`,
      "No se pudo actualizar la imagen promocional",
    );
    reloadProducts();
  };

  // El conteo alimenta el aviso de reemplazo y el botón "Quitar imagen". Se
  // pide a la base y no a la tabla: la selección puede incluir productos de
  // otras páginas que la tabla ya no tiene cargados.
  const openPromotionalImageModal = async () => {
    setPromoWithImageCount(null);
    setIsPromotionalImageModal(true);
    try {
      setPromoWithImageCount(
        await countProductsWithPromotionalImageApi(selectedProducts),
      );
    } catch (error) {
      toastError(error, "No se pudo consultar las imágenes promocionales");
    }
  };

  const handleRemovePromotionalImage = async () => {
    try {
      const { removed, skipped } =
        await removePromotionalImageApi(selectedProducts);
      toast(
        removed === 0
          ? {
              title: "Sin cambios",
              description:
                "Ninguno de los productos seleccionados tenía imagen promocional.",
              variant: "info",
            }
          : {
              title: "Imagen promocional quitada",
              description:
                `Se quitó de ${plural(removed)}.` +
                (skipped > 0 ? ` ${plural(skipped)} no tenían imagen.` : ""),
              variant: "success",
            },
      );
      reloadProducts();
    } catch (error) {
      toastError(error, "No se pudo quitar la imagen promocional");
      throw error;
    }
  };

  const handleSaveShortDescription = async (shortDescription: string) => {
    if (selectedProducts.length === 0) {
      noSelectionToast("No hay productos seleccionados");
      return;
    }
    await saveOnProducts(
      () => updateShortDescriptionApi(selectedProducts, shortDescription),
      (n) => `Descripción corta actualizada en ${plural(n)}.`,
      "No se pudo actualizar la descripción corta",
    );
  };
  const handleSaveShortDescriptionMay = async (shortDescription: string) => {
    //5
    if (selectedProducts.length === 0) {
      noSelectionToast("No hay productos seleccionados");
      return;
    }
    await saveOnProducts(
      () => updateLargeDescriptionApi(selectedProducts, shortDescription),
      (n) => `Descripción corta actualizada en ${plural(n)}.`,
      "No se pudo actualizar la descripción corta",
    );
  };

  const handleSaveOtherDescriptionMin = async (description: string) => {
    if (selectedProducts.length === 0) {
      noSelectionToast("No hay productos seleccionados");
      return;
    }
    await saveOnProducts(
      () => updateOtherDescriptionMinApi(selectedProducts, description),
      (n) => `Otra descripción min. actualizada en ${plural(n)}.`,
      "No se pudo actualizar la otra descripción min.",
    );
  };

  const handleSaveOtherDescriptionMay = async (description: string) => {
    if (selectedProducts.length === 0) {
      noSelectionToast("No hay productos seleccionados");
      return;
    }
    await saveOnProducts(
      () => updateOtherDescriptionMayApi(selectedProducts, description),
      (n) => `Otra descripción may. actualizada en ${plural(n)}.`,
      "No se pudo actualizar la otra descripción may.",
    );
  };


  const handleSaveTags = async (tagIds: number[], mode: TagMassiveMode) => {
    const isUnassign = mode === "unassign";

    if (selectedProducts.length === 0) {
      noSelectionToast(isUnassign ? "desasignar etiquetas" : "asignar etiquetas");
      return;
    }

    try {
      if (isUnassign) {
        const result = await unassignMassiveTagsApi(selectedProducts, tagIds);
        warnSkipped(result.skippedProductIds, "producto", "productos");
        toastAssignmentResult("etiquetas", "unassign", result.deleted, result.notFound);
      } else {
        const result = await assignMassiveTagsApi(selectedProducts, tagIds);
        warnSkipped(result.skippedProductIds, "producto", "productos");
        toastAssignmentResult("etiquetas", "assign", result.created, result.skipped);
      }
    } catch (error) {
      toastError(error, "Error desconocido");
      throw error;
    }
  };

  const handleSaveBrands = async (
    brandIds: number[],
    mode: MassiveBrandsMode,
  ) => {
    const isUnassign = mode === "unassign";

    if (selectedProducts.length === 0) {
      noSelectionToast(isUnassign ? "desasignar marcas" : "asignar marcas");
      return;
    }

    try {
      const result = await assignMassiveBrandsApi(selectedProducts, brandIds, mode);
      warnSkipped(result.skippedProductIds, "producto", "productos");

      if (isUnassign) {
        // El backend de marcas no devuelve notFound: son los pares pedidos
        // que no estaban asignados.
        toastAssignmentResult(
          "marcas",
          "unassign",
          result.removed,
          result.requestedPairs - result.removed,
        );
      } else {
        toastAssignmentResult("marcas", "assign", result.created, result.skipped);
      }
    } catch (error) {
      toastError(error, "Error desconocido");
      throw error;
    }
  };

  // T-596 · minStock null = "volver al valor por defecto" (borra las filas);
  // un número = se reserva esa cantidad, y 0 es no proteger la variación.
  const handleSaveMinimumStock = async (minStock: number | null) => {
    if (selectedVariations.length === 0) {
      toast({
        title: "Sin variaciones seleccionadas",
        description: "Selecciona al menos una variación para configurar el stock mínimo.",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await saveMinStock(minStock);
      warnSkipped(result.skippedIds, "variación", "variaciones");

      toast({
        title: minStock === null ? "Stock mínimo restablecido" : "Stock mínimo guardado",
        description:
          minStock === null
            ? result.cleared === 1
              ? "1 variación vuelve al valor por defecto."
              : `${result.cleared} variaciones vuelven al valor por defecto.`
            : `${minStock === 1 ? "Se reserva 1 unidad" : `Se reservan ${minStock} unidades`} en ${result.upserted === 1 ? "1 variación" : `${result.upserted} variaciones`}.`,
        variant: "success",
      });
    } catch (error) {
      toastError(error, "Error desconocido");
      throw error;
    }
  };

  const handleSaveSalesChannels = async (channelIds: number[]) => {
    //la funcion que se ejecuta al guardar
    if (selectedProducts.length === 0) {
      noSelectionToast("actualizar los canales de venta");
      return;
    }
    await saveOnProducts(
      () => updateSalesChannelsApi(selectedProducts, channelIds),
      (n) => `Canales de venta actualizados en ${plural(n)}.`,
      "No se pudieron actualizar los canales de venta",
    );
  };

  return (
    <div className="h-full min-h-0 flex flex-col gap-4">
      <MassiveEditHeader>
        <div className="flex gap-2 flex-wrap justify-end">
          {/* No depende de la selección: cambia la tienda, no los productos. */}
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setIsSiteColorsOpen(true)}
          >
            <Palette className="w-4 h-4" />
            Colores de la web
          </Button>
          {/* T-596 · La acción de la pestaña de variaciones: un valor para
              todas las seleccionadas. Mismo code que el resto de la edición
              masiva. */}
          {activeTab === "variaciones" && (
            <ComponentPermission codeIn={["products.edit"]}>
              <Button
                className="gap-2"
                disabled={selectedVariations.length === 0}
                onClick={() => setIsMinimumStockOpen(true)}
              >
                <ShieldCheck className="w-4 h-4" />
                Configurar stock mínimo
              </Button>
            </ComponentPermission>
          )}
          {/* Las diez opciones del menú escriben propiedades del producto
              (descripciones, imágenes, canales, etiquetas, marcas), solo que en
              lote: cuelgan del mismo products.edit que la ficha individual. */}
          {activeTab === "productos" && (
          <ComponentPermission codeIn={["products.edit"]}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  className="gap-2"
                  disabled={selectedProducts.length === 0}
                >
                  <Plus className="w-4 h-4" />
                  Edición masiva
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  className="gap-2"
                  onClick={() => openPromoModal("wholesale")}
                >
                  <Tag className="w-4 h-4" />
                  Texto promocional mayorista
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="gap-2"
                  onClick={() => openPromoModal("retail")}
                >
                  <Tag className="w-4 h-4" />
                  Texto promocional minorista
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="gap-2"
                  onClick={() => setIsSizeImagesModalOpen(true)}
                >
                  <Ruler className="w-4 h-4" />
                  Imágenes de tallas
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="gap-2"
                  onClick={openPromotionalImageModal}
                >
                  <Image className="w-4 h-4" />
                  Imágenes promocionales
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="gap-2"
                  onClick={() => setIsShortDesMayModalOpen(true)}
                >
                  <AlignLeft className="w-4 h-4" />
                  Descripción mayorista
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="gap-2"
                  onClick={() => setIsShortDescModalOpen(true)}
                >
                  <AlignRight className="w-4 h-4" />
                  Descripción minorista
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="gap-2"
                  onClick={() => setIsOtherDescMinModalOpen(true)}
                >
                  <AlignRight className="w-4 h-4" />
                  Otra descripción min.
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="gap-2"
                  onClick={() => setIsOtherDescMayModalOpen(true)}
                >
                  <AlignLeft className="w-4 h-4" />
                  Otra descripción may.
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="gap-2"
                  onClick={() => setIsSalesChannelsModalOpen(true)}
                >
                  <Radio className="w-4 h-4" />
                  Canales de venta
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="gap-2"
                  onClick={() => setIsAssignTagsOpen(true)}
                >
                  <Tags className="w-4 h-4" />
                  Etiquetas
                </DropdownMenuItem>
                {!hideBrands && (
                  <DropdownMenuItem
                    className="gap-2"
                    onClick={() => setIsAssignBrandsOpen(true)}
                  >
                    <Bookmark className="w-4 h-4" />
                    Marcas
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </ComponentPermission>
          )}
        </div>
      </MassiveEditHeader>

      {/* Dos vistas de lo mismo con distinto registro: la de siempre, por
          producto, y la de variaciones (T-596), por SKU, que es la única forma
          de configurar un mínimo que se guarda por variation_id. */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex flex-col flex-1 min-h-0 gap-4"
      >
        <TabsList className="w-fit">
          <TabsTrigger value="productos">Productos</TabsTrigger>
          <TabsTrigger value="variaciones">Variaciones</TabsTrigger>
        </TabsList>

        <TabsContent
          value="productos"
          className="flex-1 min-h-0 mt-0 data-[state=inactive]:hidden"
        >
          <Card className="flex flex-col h-full min-h-0 overflow-hidden">
            <CardHeader className="!p-4 space-y-0 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <div className="flex items-center gap-2">
                <ProductsFilterBar
                  search={search}
                  onSearchChange={(value) =>
                    guardProducts(() => onSearchChange(value))
                  }
                  onOpen={onOpenFilterModal}
                  order={filters.order}
                  onOrderChange={(order) =>
                    guardProducts(() => onOrderChange(order))
                  }
                  hasActiveFilters={hasActiveFilters}
                />
              </div>
              <SelectedCount count={selectedProducts.length} />
            </CardHeader>

            <CardContent className="p-0 flex-1 min-h-0 overflow-auto">
              <MassiveEditProductsTable
                search={search}
                products={products}
                loading={loading}
                pageSize={pagination.p_size}
                selectedProducts={selectedProducts}
                onToggleAllProductsSelection={toggleSelectAll}
                onToggleProductSelection={toggleProductSelection}
              />
            </CardContent>

            <CardFooter className="!p-0">
              <PaginationBar
                pagination={pagination}
                onPageChange={onPageChange}
                onPageSizeChange={handlePageSizeChange}
              />
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent
          value="variaciones"
          className="flex-1 min-h-0 mt-0 data-[state=inactive]:hidden"
        >
          <Card className="flex flex-col h-full min-h-0 overflow-hidden">
            <CardHeader className="!p-4 space-y-0 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <div className="flex items-center gap-2">
                <ProductsFilterBar
                  search={variationSearch}
                  onSearchChange={(value) =>
                    guardVariations(() => onVariationSearchChange(value))
                  }
                  onOpen={onOpenVariationFilterModal}
                  order={variationFilters.order}
                  onOrderChange={(order) =>
                    guardVariations(() => onVariationOrderChange(order))
                  }
                  hasActiveFilters={hasActiveVariationFilters}
                />
              </div>
              <SelectedCount count={selectedVariations.length} />
            </CardHeader>

            <CardContent className="p-0 flex-1 min-h-0 overflow-auto">
              <MassiveEditVariationsTable
                search={variationSearch}
                variations={variations}
                loading={loadingVariations}
                pageSize={variationPagination.p_size}
                defaultMinStock={defaultMinStock}
                selectedVariations={selectedVariations}
                onToggleAllVariationsSelection={toggleAllVariations}
                onToggleVariationSelection={toggleVariationSelection}
              />
            </CardContent>

            <CardFooter className="!p-0">
              <PaginationBar
                pagination={variationPagination}
                onPageChange={onVariationPageChange}
                onPageSizeChange={handleVariationPageSizeChange}
              />
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>

      <ProductsFilterModal
        isOpen={isOpenFilterModal}
        selectedCategories={selectedCategories}
        onChangeSelectedCategories={(items) => {
          pendingProductCategories.current = items;
        }}
        tags={tags}
        brands={brands}
        showPromotionalImageFilter
        filters={filters}
        onClose={onCloseFilterModal}
        onApply={(newFilters) =>
          guardProducts(() => {
            setSelectedCategories(pendingProductCategories.current);
            onApplyFilter(newFilters);
          })
        }
      />

      {/* Mismo modal de filtros, con el select de atributo que solo se pinta
          cuando se le pasan términos. */}
      <ProductsFilterModal
        isOpen={isOpenVariationFilterModal}
        selectedCategories={variationCategories}
        onChangeSelectedCategories={(items) => {
          pendingVariationCategories.current = items;
        }}
        tags={variationTags}
        brands={variationBrands}
        terms={terms}
        filters={variationFilters}
        onClose={onCloseVariationFilterModal}
        onApply={(newFilters) =>
          guardVariations(() => {
            setVariationCategories(pendingVariationCategories.current);
            onApplyVariationFilter(newFilters);
          })
        }
      />

      <DeselectConfirmDialog {...deselectDialogProps} />

      <MinimumStockModal
        isOpen={isMinimumStockOpen}
        onClose={() => setIsMinimumStockOpen(false)}
        selectedCount={selectedVariations.length}
        channelName={wholesaleChannel?.name ?? null}
        defaultMinStock={defaultMinStock}
        onSave={handleSaveMinimumStock}
      />
      <PromotionalTextModal
        web={promoWeb}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        selectedCount={selectedProducts.length}
        onSave={handleSavePromo}
        onRemove={handleRemovePromo}
      />
      <SizeImagesModal
        isOpen={isSizeImagesModalOpen}
        onClose={() => setIsSizeImagesModalOpen(false)}
        selectedCount={selectedProducts.length}
        onSave={handleSaveSizeImages}
      />
      <PromotionalImageModal
        isOpen={isPromotionalImageModal}
        onClose={() => setIsPromotionalImageModal(false)}
        selectedCount={selectedProducts.length}
        withImageCount={promoWithImageCount}
        onSave={handleSavePromotionalImage}
        onRemove={handleRemovePromotionalImage}
      />
      <ShortDescriptionMayModal
        isOpen={isShortDesMayModalOpen}
        onClose={() => setIsShortDesMayModalOpen(false)}
        selectedCount={selectedProducts.length}
        onSave={handleSaveShortDescriptionMay}
      />
      <ShortDescriptionModal
        isOpen={isShortDescModalOpen}
        onClose={() => setIsShortDescModalOpen(false)}
        selectedCount={selectedProducts.length}
        onSave={handleSaveShortDescription}
      />
      <OtherDescriptionMinModal
        isOpen={isOtherDescMinModalOpen}
        onClose={() => setIsOtherDescMinModalOpen(false)}
        selectedCount={selectedProducts.length}
        onSave={handleSaveOtherDescriptionMin}
      />
      <OtherDescriptionMayModal
        isOpen={isOtherDescMayModalOpen}
        onClose={() => setIsOtherDescMayModalOpen(false)}
        selectedCount={selectedProducts.length}
        onSave={handleSaveOtherDescriptionMay}
      />
      <SalesChannelsModal
        isOpen={isSalesChannelsModalOpen}
        onClose={() => setIsSalesChannelsModalOpen(false)}
        selectedCount={selectedProducts.length}
        onSave={handleSaveSalesChannels}
      />
      <AssignTagsModal
        isOpen={isAssignTagsOpen}
        onClose={() => setIsAssignTagsOpen(false)}
        selectedCount={selectedProducts.length}
        onSave={handleSaveTags}
      />
      <AssignBrandsModal
        isOpen={isAssignBrandsOpen}
        onClose={() => setIsAssignBrandsOpen(false)}
        selectedCount={selectedProducts.length}
        onSave={handleSaveBrands}
      />
      <SiteColorsModal
        isOpen={isSiteColorsOpen}
        onClose={() => setIsSiteColorsOpen(false)}
      />
    </div>
  );
};

export default PromotionalTextPage;
