import React, { useMemo } from 'react';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DateField } from '@/shared/components/date-range';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { X, Upload, Save, ArrowLeft, ChevronDown, Edit } from 'lucide-react';
import WysiwygEditor from '@/components/ui/wysiwyg-editor';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandItem } from '@/components/ui/command';
import { useAddProduct } from '../hooks/useAddProduct';
import PromotionalTextSection from '../components/products/PromotionalTextSection';
import CategoryQuickAddForm from '../components/products/CategoryQuickAddForm';
import TagsComboboxInput from '../components/products/TagsComboboxInput';
import BrandQuickAddForm from '../components/products/BrandQuickAddForm';
import ExhibitionSection from '../components/products/ExhibitionSection';
import ProductFormSkeleton from '../components/products/ProductFormSkeleton';
import { buildCategoryTree, flattenCategoryTree } from '../utils/categoryTree';
import { useHideBrands } from '@/shared/hooks/useHideBrands';

const AddProduct = ({ viewOnly = false }: { viewOnly?: boolean }) => {
  const {
    isEditMode,
    productId,
    productName,
    setProductName,
    shortDescription,
    setShortDescription,
    promotionalText,
    setPromotionalText,
    promotionalBgColor,
    setPromotionalBgColor,
    promotionalTextColor,
    setPromotionalTextColor,
    wholesalePromo,
    setWholesalePromo,
    sizesImageUrl,
    sizesRefImageUrl,
    sizesMobileImageUrl,
    handleSizeImageUpload,
    removeSizeImage,
    description,
    setDescription,
    selectedCategories,
    isVariable,
    isActive,
    isWeb,
    createdAt,
    setIsVariable,
    setIsActive,
    setIsWeb,
    setCreatedAt,
    isExhibition,
    setIsExhibition,
    exhibitionFrom,
    setExhibitionFrom,
    exhibitionTo,
    setExhibitionTo,
    productImages,
    variations,
    variationSkus,
    selectedTermGroups,
    setSelectedTermGroups,
    selectedTerms,
    categories,
    termGroups,
    terms,
    priceLists,
    warehouses,
    stockTypes,
    channels,
    selectedChannels,
    tags,
    brands,
    selectedTags,
    selectedBrands,
    selectedStockType,
    setSelectedStockType,
    loading,
    isLoadingProduct,
    initialDataLoaded,
    showResetVariationsDialog,
    confirmResetVariations,
    cancelResetVariations,
    handleImageUpload,
    removeImage,
    handleDragStart,
    handleDragOver,
    handleDrop,
    toggleCategorySelection,
    createCategory,
    createTagInline,
    createBrandInline,
    toggleChannelSelection,
    toggleTagSelection,
    toggleBrandsSelection,
    toggleTermSelection,
    updateVariationPrice,
    updateVariationStock,
    toggleVariationImage,
    getVariationLabel,
    getStockForType,
    handleSubmit,
    navigate,
  } = useAddProduct();

  // Procesar categorías en estructura jerárquica
  const hierarchicalCategories = useMemo(() => {
    const tree = buildCategoryTree(categories);
    return flattenCategoryTree(tree);
  }, [categories]);

  // Las marcas no tienen jerarquía (son filas de `tags` con type = 'brand'),
  // pero se ordenan alfabéticamente igual que cada nivel del árbol de categorías
  // para que una marca recién creada no quede al final de la lista.
  const [hideBrands] = useHideBrands();
  const sortedBrands = useMemo(
    () => [...brands].sort((a, b) => a.name.localeCompare(b.name)),
    [brands]
  );

  // Mientras llega el producto a editar se ve la página con su cabecera y las
  // Cards en gris, no un «Cargando…» que la tape entera.
  const loadingProduct = isEditMode && (isLoadingProduct || !initialDataLoaded);

  return (
    <div className="relative space-y-6 min-w-0 overflow-hidden">
      {/* Reset Variations Confirmation Dialog */}
      <AlertDialog open={showResetVariationsDialog} onOpenChange={(open) => !open && cancelResetVariations()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Resetear variaciones</AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                Está a punto de modificar los atributos del producto. Esto reseteará todas las variaciones
                existentes y creará nuevas combinaciones con los campos vacíos.
              </p>
              <p>
                Las variaciones anteriores serán desactivadas (no se eliminarán si tienen pedidos asociados).
              </p>
              <p className="font-medium">
                ¿Desea continuar?
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelResetVariations}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmResetVariations}>
              Sí, resetear variaciones
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => navigate('/products')}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="text-2xl font-bold text-foreground">
            {viewOnly ? 'Ver producto' : (isEditMode ? 'Editar producto' : 'Añadir producto')}
          </h1>
        </div>
        <div className="flex gap-3">
          {viewOnly && productId && (
            <Button variant="outline" onClick={() => navigate(`/products/edit/${productId}`)}>
              <Edit className="w-4 h-4 mr-2" />
              Editar
            </Button>
          )}
          <Button variant="outline" onClick={() => navigate('/products')}>
            {viewOnly ? 'Volver' : 'Cancelar'}
          </Button>
          {!viewOnly && (
            <Button onClick={handleSubmit} disabled={loading || loadingProduct}>
              <Save className="w-4 h-4 mr-2" />
              {loading ? 'Guardando...' : (isEditMode ? 'Actualizar Producto' : 'Guardar Producto')}
            </Button>
          )}
        </div>
      </div>

      {loadingProduct ? (
        <ProductFormSkeleton hideBrands={hideBrands} />
      ) : (
      <>
      {/* Main Grid - 2 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left Column - 8 columns */}
        <div className="lg:col-span-8 space-y-6 min-w-0">

          {/* General Data Card */}
          <Card>
            <CardHeader>
              <CardTitle>Datos generales</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="productName">Nombre del producto *</Label>
                <Input
                  id="productName"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Ingrese el nombre del producto"
                  disabled={viewOnly}
                />
              </div>

              <WysiwygEditor
                label="Descripción Minorista"
                value={shortDescription}
                onChange={setShortDescription}
                placeholder="Descripción breve del producto"
                height="200px"
                toolbar="basic"
                disabled={viewOnly}
              />

              <PromotionalTextSection
                promotionalText={promotionalText}
                setPromotionalText={setPromotionalText}
                promotionalBgColor={promotionalBgColor}
                setPromotionalBgColor={setPromotionalBgColor}
                promotionalTextColor={promotionalTextColor}
                setPromotionalTextColor={setPromotionalTextColor}
                disabled={viewOnly}
                label="Texto promocional (web minorista)"
                idPrefix="retailPromo"
              />

              <WysiwygEditor
                label="Descripción Mayoritsa"
                value={description}
                onChange={setDescription}
                placeholder="Descripción detallada del producto"
                height="200px"
                toolbar="full"
                disabled={viewOnly}
              />

              {/* S-393: la web mayorista tiene su propia franja; vacía = sin franja allí */}
              <PromotionalTextSection
                promotionalText={wholesalePromo.text}
                setPromotionalText={(text) => setWholesalePromo((prev) => ({ ...prev, text }))}
                promotionalBgColor={wholesalePromo.bgColor}
                setPromotionalBgColor={(bgColor) => setWholesalePromo((prev) => ({ ...prev, bgColor }))}
                promotionalTextColor={wholesalePromo.textColor}
                setPromotionalTextColor={(textColor) => setWholesalePromo((prev) => ({ ...prev, textColor }))}
                disabled={viewOnly}
                label="Texto promocional (web mayorista)"
                idPrefix="wholesalePromo"
              />

              <div className="flex items-center space-x-2">
                <Switch
                  id="isVariable"
                  checked={isVariable}
                  onCheckedChange={setIsVariable}
                  disabled={viewOnly}
                />
                <Label htmlFor="isVariable">¿Es un producto variable?</Label>
              </div>
            </CardContent>
          </Card>

          {/* Variation Details Card - Full Width */}
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>{isVariable ? 'Detalles de variaciones' : 'Detalles del producto'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 min-w-0">

              {/* Attributes Section (only for variable products) */}
              {isVariable && (
                <div className="space-y-4">
                  <Label className="text-base font-semibold">Atributos del producto</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {termGroups.filter(g => g.is_active !== false).map(group => {
                      const groupTerms = terms.filter(term => term.term_group_id === group.id && term.is_active !== false);
                      const selectedGroupTerms = selectedTerms[group.id] || [];

                      return (
                        <div key={group.id} className="space-y-2">
                          <Label className="text-sm font-medium">
                            {group.name}
                            {group.description && (
                              <span className="text-xs text-muted-foreground font-normal ml-1">— {group.description}</span>
                            )}
                          </Label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                className="w-full justify-between"
                                disabled={viewOnly}
                              >
                                {selectedGroupTerms.length > 0
                                  ? `${selectedGroupTerms.length} seleccionado${selectedGroupTerms.length > 1 ? 's' : ''}`
                                  : `Seleccionar ${group.name.toLowerCase()}`
                                }
                                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-full p-0" align="start">
                              <Command>
                                <CommandEmpty>No se encontraron opciones.</CommandEmpty>
                                <CommandGroup className="max-h-64 overflow-auto">
                                  {groupTerms.map(term => (
                                    <CommandItem
                                      key={term.id}
                                      onSelect={() => {
                                        toggleTermSelection(group.id, term.id);
                                        if (!selectedTermGroups.includes(group.id)) {
                                          setSelectedTermGroups(prev => [...prev, group.id]);
                                        }
                                      }}
                                    >
                                      <Checkbox
                                        checked={selectedGroupTerms.includes(term.id)}
                                        className="mr-2"
                                      />
                                      {term.name}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </Command>
                            </PopoverContent>
                          </Popover>

                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tabs for Prices, Inventory, Images */}
              {variations.length > 0 && (
                <Tabs defaultValue="prices" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="prices">Precios</TabsTrigger>
                    <TabsTrigger value="inventory">Inventario</TabsTrigger>
                    <TabsTrigger value="images">Imágenes</TabsTrigger>
                  </TabsList>

                  {/* Prices Tab */}
                  <TabsContent value="prices" className="mt-4">
                    <div className="border rounded-lg overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="min-w-[150px] sticky left-0 bg-background">Variación</TableHead>
                            {priceLists.map(pl => (
                              <TableHead key={pl.id} colSpan={2} className="text-center min-w-[200px]">
                                {pl.name}
                                <div className="text-xs font-normal text-muted-foreground mt-1">
                                  <span className="inline-block w-1/2">Precio</span>
                                  <span className="inline-block w-1/2">Oferta</span>
                                </div>
                              </TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {variations.map(variation => (
                            <TableRow key={variation.id}>
                              <TableCell className="font-medium sticky left-0 bg-inherit">
                                <div className="flex flex-col">
                                  <span>{getVariationLabel(variation)}</span>
                                  {variationSkus[variation.id] && (
                                    <span className="text-xs text-muted-foreground">
                                      SKU: {variationSkus[variation.id]}
                                    </span>
                                  )}
                                </div>
                              </TableCell>
                              {priceLists.map(pl => {
                                const price = variation.prices.find(p => p.price_list_id === pl.id);
                                return (
                                  <React.Fragment key={pl.id}>
                                    <TableCell className="p-2">
                                      <Input
                                        type="number"
                                        placeholder="0.00"
                                        min={0}
                                        value={price?.price === 0 ? '' : price?.price ?? ''}
                                        onKeyDown={(e) => e.key === "-" && e.preventDefault()}
                                        onChange={(e) => updateVariationPrice(variation.id, pl.id, 'price', e.target.value)}
                                        className="h-8 text-sm"
                                        disabled={viewOnly}
                                      />
                                    </TableCell>
                                    <TableCell className="p-2">
                                      <Input
                                        type="number"
                                        placeholder="0.00"
                                        min={0}
                                        value={price?.sale_price ?? ''}
                                        onKeyDown={(e) => e.key === "-" && e.preventDefault()}
                                        onChange={(e) => updateVariationPrice(variation.id, pl.id, 'sale_price', e.target.value)}
                                        className="h-8 text-sm"
                                        disabled={viewOnly}
                                      />
                                    </TableCell>
                                  </React.Fragment>
                                );
                              })}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>

                  {/* Inventory Tab */}
                  <TabsContent value="inventory" className="mt-4">
                    {/* Stock Type Filter */}
                    <div className="mb-4 flex items-center gap-3">
                      <Label className="text-sm font-medium">Tipo de Inventario:</Label>
                      <Select
                        value={selectedStockType?.toString() || ''}
                        onValueChange={(value) => setSelectedStockType(Number(value))}
                      >
                        <SelectTrigger className="w-[200px]">
                          <SelectValue placeholder="Seleccionar tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          {stockTypes.map(type => (
                            <SelectItem key={type.id} value={type.id.toString()}>
                              {type.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="border rounded-lg overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="min-w-[150px] sticky left-0 bg-background">Variación</TableHead>
                            {warehouses.map(wh => (
                              <TableHead key={wh.id} className="text-center min-w-[120px]">
                                {wh.name}
                              </TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {variations.map(variation => (
                            <TableRow key={variation.id}>
                              <TableCell className="font-medium sticky left-0 bg-inherit">
                                <div className="flex flex-col">
                                  <span>{getVariationLabel(variation)}</span>
                                  {variationSkus[variation.id] && (
                                    <span className="text-xs text-muted-foreground">
                                      SKU: {variationSkus[variation.id]}
                                    </span>
                                  )}
                                </div>
                              </TableCell>
                              {warehouses.map(wh => {
                                const stockValue = getStockForType(variation, wh.id, selectedStockType);
                                return (
                                  <TableCell key={wh.id} className="p-2">
                                    <Input
                                      type="number"
                                      placeholder="0"
                                      min={0}
                                      value={stockValue ?? ''}
                                      onKeyDown={(e) => e.key === "-" && e.preventDefault()}
                                      onChange={(e) => updateVariationStock(variation.id, wh.id, e.target.value, selectedStockType || undefined)}
                                      className="h-8 text-sm"
                                      disabled={viewOnly}
                                    />
                                  </TableCell>
                                );
                              })}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>

                  {/* Images Tab */}
                  <TabsContent value="images" className="mt-4">
                    {productImages.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">
                        No hay imágenes disponibles. Agregue imágenes en la sección "Galería general".
                      </p>
                    ) : (
                      <div className="border rounded-lg overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="min-w-[150px] sticky left-0 bg-background">Variación</TableHead>
                              <TableHead>Imágenes disponibles</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {variations.map(variation => (
                              <TableRow key={variation.id}>
                                <TableCell className="font-medium sticky left-0 bg-inherit">
                                  <div className="flex flex-col">
                                    <span>{getVariationLabel(variation)}</span>
                                    {variationSkus[variation.id] && (
                                      <span className="text-xs text-muted-foreground">
                                        SKU: {variationSkus[variation.id]}
                                      </span>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-wrap gap-2">
                                    {productImages
                                      .sort((a, b) => a.order - b.order)
                                      .map(image => {
                                        const isSelected = variation.selectedImages.includes(image.id);
                                        return (
                                          <div
                                            key={image.id}
                                            className={`relative w-16 h-16 cursor-pointer select-none rounded-lg overflow-hidden border-2 transition-all ${isSelected ? 'border-primary ring-2 ring-primary/30' : 'border-border hover:border-primary/50'
                                              }`}
                                            onClick={() => toggleVariationImage(variation.id, image.id)}
                                          >
                                            <img
                                              src={image.preview}
                                              alt="Product"
                                              className="w-full h-full object-cover"
                                            />
                                            {isSelected && (
                                              <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                                                <div className="w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                                                  <span className="-foreground text-xs">✓</span>
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>

        </div>

        {/* Right Column - 4 columns */}
        <div className="lg:col-span-4 space-y-6">

          {/* Sales Channels Card */}
          <Card>
            <CardHeader>
              <CardTitle>Canales de venta</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="isActive" className="cursor-pointer">Activo (Tienda física)</Label>
                <Switch
                  id="isActive"
                  checked={isActive}
                  onCheckedChange={setIsActive}
                  disabled={viewOnly}
                />
              </div>
              {channels.map((channel) => (
                <div key={channel.id} className="flex items-center justify-between">
                  <Label htmlFor={`channel-${channel.id}`} className="cursor-pointer">{channel.name}</Label>
                  <Switch
                    id={`channel-${channel.id}`}
                    checked={selectedChannels.includes(channel.id)}
                    onCheckedChange={() => toggleChannelSelection(channel.id)}
                    disabled={viewOnly}
                  />
                </div>
              ))}

              {/* Fecha de creación */}
              <div className="pt-2 border-t">
                <Label htmlFor="createdAt" className="text-sm text-muted-foreground mb-1 block">
                  Fecha de creación
                </Label>
                <DateField
                  id="createdAt"
                  value={createdAt || null}
                  onChange={(value) => setCreatedAt(value ?? "")}
                  disabled={viewOnly}
                  className="w-full"
                />
              </div>
            </CardContent>
          </Card>

          {/* General Gallery Card */}
          <Card>
            <CardHeader>
              <CardTitle>Galería general</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <input
                  id="images"
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById('images')?.click()}
                  className="w-full"
                  disabled={loading || viewOnly}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {loading ? 'Subiendo...' : 'Seleccionar imágenes'}
                </Button>
              </div>

              {productImages.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {productImages
                    .sort((a, b) => a.order - b.order)
                    .map(image => (
                      <div
                        key={image.id}
                        className="relative aspect-square group cursor-move select-none"
                        draggable={!viewOnly}
                        onDragStart={viewOnly ? undefined : (e) => handleDragStart(e, image.id)}
                        onDragOver={viewOnly ? undefined : (e) => handleDragOver(e, image.id)}
                        onDragEnd={viewOnly ? undefined : handleDrop}
                      >
                        <img
                          src={image.preview}
                          alt="Preview"
                          className="w-full h-full object-cover rounded-lg border pointer-events-none"
                          draggable={false}
                        />
                        {!viewOnly && (
                          <Button
                            size="sm"
                            variant="destructive"
                            className="absolute top-1 right-1 h-5 w-5 p-0 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeImage(image.id);
                            }}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        )}
                        <div className="absolute bottom-1 left-1 bg-black/70 text-white text-xs px-1.5 py-0.5 rounded pointer-events-none">
                          {image.order + 1}
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {productImages.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No hay imágenes. Arrastre para reordenar.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Categories Card */}
          <Card>
            <CardHeader>
              <CardTitle>Categorías</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 max-h-[300px] overflow-y-auto">
                {hierarchicalCategories.map(category => (
                  <div
                    key={category.id}
                    className="flex items-center space-x-2"
                    style={{ paddingLeft: `${category.level * 16}px` }}
                  >
                    <Checkbox
                      id={`category-${category.id}`}
                      checked={selectedCategories.includes(category.id)}
                      onCheckedChange={() => toggleCategorySelection(category.id)}
                      disabled={viewOnly}
                    />
                    <Label
                      htmlFor={`category-${category.id}`}
                      className="text-sm cursor-pointer flex items-center gap-1"
                    >
                      {category.level > 0 && (
                        <span className="text-muted-foreground text-xs">└</span>
                      )}
                      {category.name}
                    </Label>
                  </div>
                ))}
              </div>

              {!viewOnly && (
                <div className="mt-3">
                  <CategoryQuickAddForm
                    categories={categories}
                    onCreate={createCategory}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Etiquetas Card */}
          <Card>
            <CardHeader>
              <CardTitle>Etiquetas</CardTitle>
            </CardHeader>
            <CardContent>
              <TagsComboboxInput
                tags={tags}
                selectedTags={selectedTags}
                onSelect={toggleTagSelection}
                onRemove={toggleTagSelection}
                onCreateTag={createTagInline}
                disabled={viewOnly}
              />
            </CardContent>
          </Card>

          {/* Marcas Card */}
          {!hideBrands && (
            <Card>
              <CardHeader>
                <CardTitle>Marcas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-1 max-h-[300px] overflow-y-auto">
                  {sortedBrands.map(brand => (
                    <div key={brand.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`brand-${brand.id}`}
                        checked={selectedBrands.includes(brand.id)}
                        onCheckedChange={() => toggleBrandsSelection(brand.id)}
                        disabled={viewOnly}
                      />
                      <Label
                        htmlFor={`brand-${brand.id}`}
                        className="text-sm cursor-pointer flex items-center gap-1"
                      >
                        {brand.name}
                      </Label>
                    </div>
                  ))}
                </div>

                {!viewOnly && (
                  <div className="mt-3">
                    <BrandQuickAddForm onCreate={createBrandInline} />
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Sizes Image Card */}
          <Card>
            <CardHeader>
              <CardTitle>Imagen de tallas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Imagen de tallas */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Imagen de tallas</p>
                <input
                  id="sizesImage"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleSizeImageUpload(file, 'sizes');
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById('sizesImage')?.click()}
                  className="w-full"
                  disabled={loading || viewOnly}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Tabla de tallas
                </Button>
                {sizesImageUrl && (
                  <div className="relative">
                    <img
                      src={sizesImageUrl}
                      alt="Imagen de tallas"
                      className="w-full rounded-lg border object-contain max-h-[200px]"
                    />
                    {!viewOnly && (
                      <Button
                        size="sm"
                        variant="destructive"
                        className="absolute top-1 right-1 h-6 w-6 p-0"
                        onClick={() => removeSizeImage('sizes')}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* Imagen de referencia de tallas */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Imagen de referencia</p>
                <input
                  id="sizesRefImage"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleSizeImageUpload(file, 'sizes-ref');
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById('sizesRefImage')?.click()}
                  className="w-full"
                  disabled={loading || viewOnly}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Referencia
                </Button>
                {sizesRefImageUrl && (
                  <div className="relative">
                    <img
                      src={sizesRefImageUrl}
                      alt="Imagen de referencia de tallas"
                      className="w-full rounded-lg border object-contain max-h-[200px]"
                    />
                    {!viewOnly && (
                      <Button
                        size="sm"
                        variant="destructive"
                        className="absolute top-1 right-1 h-6 w-6 p-0"
                        onClick={() => removeSizeImage('sizes-ref')}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
              {/* Imagen de tallas para móvil (opcional) */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Imagen para móvil (opcional)</p>
                <input
                  id="sizesMobileImage"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleSizeImageUpload(file, 'sizes-mobile');
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById('sizesMobileImage')?.click()}
                  className="w-full"
                  disabled={loading || viewOnly}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Móvil
                </Button>
                {sizesMobileImageUrl && (
                  <div className="relative">
                    <img
                      src={sizesMobileImageUrl}
                      alt="Imagen de tallas para móvil"
                      className="w-full rounded-lg border object-contain max-h-[200px]"
                    />
                    {!viewOnly && (
                      <Button
                        size="sm"
                        variant="destructive"
                        className="absolute top-1 right-1 h-6 w-6 p-0"
                        onClick={() => removeSizeImage('sizes-mobile')}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
              </div>
            </CardContent>
          </Card>

          {/* Exhibition Card */}
          <ExhibitionSection
            isExhibition={isExhibition}
            setIsExhibition={setIsExhibition}
            exhibitionFrom={exhibitionFrom}
            setExhibitionFrom={setExhibitionFrom}
            exhibitionTo={exhibitionTo}
            setExhibitionTo={setExhibitionTo}
            disabled={viewOnly}
          />
        </div>
      </div>
      </>
      )}
    </div>
  );
};

export default AddProduct;
