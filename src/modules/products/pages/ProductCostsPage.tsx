import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableLoadingArea } from "@/shared/components/table-loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Edit, Save, Loader2, Search, ListFilter } from "lucide-react";
import { useProductCosts } from "../hooks/useProductCosts";
import ProdutCostsFilterModal from "../components/product-costs/ProdutCostsFilterModal";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar";
import { ComponentPermission } from "@/shared/components/component-permission";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";

const ProductCosts = () => {
  const {
    products,
    loading,
    isEditing,
    isSaving,
    hasChanges,
    search,
    isOpenFilterModal,
    filters,
    categories,
    pagination,
    hasActiveFilters,
    onPageChange,
    handlePageSizeChange,
    onOrderChange,
    onSearchChange,
    handleCostChange,
    getCostValue,
    handleEdit,
    handleCancel,
    handleSave,
    onOpenFilterModal,
    onCloseFilterModal,
    onApplyFilter,
  } = useProductCosts();

  return (
    <div className="h-full min-h-0 flex flex-col gap-4">
      {/* ProductCostsHeader */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-foreground">
          Costos de productos
        </h1>
        {/* Un solo envoltorio para los tres botones: son el mismo flujo de
            edición, y Cancelar/Actualizar ni siquiera existen hasta entrar en
            modo edición. Sin el code no se puede entrar, y los inputs de costo
            ya están deshabilitados fuera de ese modo. */}
        <ComponentPermission codeIn={["product_costs.edit"]}>
          <div className="flex gap-2">
            {!isEditing ? (
              <Button onClick={handleEdit}>
                <Edit className="w-4 h-4 mr-2" />
                Editar
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={handleCancel}>
                  Cancelar
                </Button>
                <Button onClick={handleSave} disabled={!hasChanges || isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Actualizar
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </ComponentPermission>
      </div>

      <Card className="flex flex-col min-h-0 overflow-hidden">
        <CardHeader className="!p-4">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                type="text"
                placeholder="Buscar productos..."
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent flex-1 w-full sm:w-[300px]"
              />
            </div>
            <TooltipIconButton onClick={onOpenFilterModal} variant={hasActiveFilters ? "default" : "outline"} icon={<ListFilter className="w-4 h-4" />} label="Filtrar" />

            <Select
              value={filters.order || "none"}
              onValueChange={(value) =>
                onOrderChange(value === "none" ? "none" : value)
              }
            >
              <SelectTrigger className="w-auto">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sin orden</SelectItem>
                <SelectItem value="alp-asc">Nombre (A-Z)</SelectItem>
                <SelectItem value="alp-dsc">Nombre (Z-A)</SelectItem>
                <SelectItem value="cost-asc">Costo más bajo</SelectItem>
                <SelectItem value="cost-dsc">Costo más alto</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
          <TableLoadingArea loading={loading} rowCount={products.length} className="h-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead>Variación</TableHead>
                  <TableHead>Costo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Cargando costos...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      No se encontraron productos
                    </TableCell>
                  </TableRow>
                ) : products.map((item) => (
                  <TableRow key={item.variation_id}>
                    <TableCell className="font-mono text-sm">
                      {item.sku}
                    </TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {item.term}
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={getCostValue(item.variation_id, item.cost)}
                        onKeyDown={(e) => e.key === "-" && e.preventDefault()}
                        onChange={(e) =>
                          handleCostChange(item.variation_id, e.target.value)
                        }
                        onWheel={(e) => e.currentTarget.blur()}
                        disabled={!isEditing}
                        className="w-32 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableLoadingArea>
        </CardContent>
        <CardFooter className="!p-0">
          <PaginationBar pagination={pagination}
            onPageChange={onPageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </CardFooter>
      </Card>

      <ProdutCostsFilterModal
        isOpen={isOpenFilterModal}
        filters={filters}
        categories={categories}
        onClose={onCloseFilterModal}
        onApply={onApplyFilter}
      />
    </div>
  );
};

export default ProductCosts;
