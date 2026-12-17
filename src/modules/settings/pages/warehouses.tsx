import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import PaginationBar from '@/shared/components/pagination-bar/PaginationBar';
import { CardFooter } from '@/components/ui/card';
import WarehousesTable from '../components/warehouses/WarehousesTable';
import useWarehouses from '../hooks/useWarehouses';
import WarehousesFilterBar from '../components/warehouses/WrehousesFilterBar';
import WarehouserFilterModal from '../components/warehouses/WarehousesFilterModal';
import { WarehouseDeleteDialog } from '../components/warehouses/WarehouseDeleteDialog';
import type { WarehouseView } from '../types/Warehouses.types';
import { ComponentPermission } from '@/shared/components/component-permission';



const WarehousesList = ({ embedded = false }: { embedded?: boolean }) => {
    const [warehouseToDelete, setWarehouseToDelete] = useState<WarehouseView | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const { warehouses, loading, pagination, search, filters, isOpenFilterModal, hasActiveFilters, handleCloseFilterModal, handleOpenFilterModal, handlePageChange, handleSizeChange, handleSearchChange, handleApplyFilter, handleDeleteWarehouse } = useWarehouses();

    const handleConfirmDelete = async () => {
        if (!warehouseToDelete) return;
        setIsDeleting(true);
        await handleDeleteWarehouse(warehouseToDelete.id);
        setIsDeleting(false);
        setWarehouseToDelete(null);
    };

    // Botón de crear: arriba a la derecha en la pantalla suelta y, dentro de
    // Negocio (embedded), en la card de la tabla junto a los filtros.
    const createAction = (
        <>
            {/* El botón lleva a /settings/warehouses/create, ya protegida con
                warehouses.create: se reutiliza ese code para no ofrecer un
                botón que acaba en una pantalla bloqueada. */}
            <ComponentPermission codeIn={["warehouses.create"]}>
                <Button asChild className="gap-2">
                    <Link to="/settings/warehouses/create">
                        <Plus className="w-4 h-4" />
                        Crear Almacén
                    </Link>
                </Button>
            </ComponentPermission>
        </>
    );

    return (
        <div className="h-full min-h-0 flex flex-col gap-4">
            {/* Header */}
            {!embedded && (
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-foreground">Listado de almacenes</h1>
                    {createAction}
                </div>
            )}


            {/* Warehouses Filter Modal */}
            <WarehouserFilterModal
                filters={filters}
                isOpen={isOpenFilterModal}
                onClose={handleCloseFilterModal}
                onApply={handleApplyFilter}
            />
            {/* Warehouses Table */}
            <Card className="flex flex-col min-h-0 overflow-hidden">
                <CardHeader className="!p-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <WarehousesFilterBar
                            search={search}
                            onSearchChange={handleSearchChange}
                            onOpen={handleOpenFilterModal}
                            hasActiveFilters={hasActiveFilters}
                        />
                        {embedded && createAction}
                    </div>
                </CardHeader>
                <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
                    <WarehousesTable
                        warehouses={warehouses}
                        loading={loading}
                        pageSize={pagination.p_size}
                        onDeleteClick={setWarehouseToDelete}
                    />
                </CardContent>
                <CardFooter className="!p-0">
                    <PaginationBar
                        pagination={pagination}
                        onPageChange={handlePageChange}
                        onPageSizeChange={handleSizeChange}
                    />
                </CardFooter>
            </Card>

            <WarehouseDeleteDialog
                open={!!warehouseToDelete}
                onOpenChange={(open) => !open && setWarehouseToDelete(null)}
                warehouse={warehouseToDelete}
                onConfirm={handleConfirmDelete}
                isDeleting={isDeleting}
            />
        </div>
    );
};

export default WarehousesList;
