import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import PaginationBar from '@/shared/components/pagination-bar/PaginationBar';
import { CardFooter } from '@/components/ui/card';
import BranchesTable from '../components/branches/BranchesTable';
import useBranches from '../hooks/useBranches';
import BranchesFilterBar from '../components/branches/BranchesFilterBar';
import BranchesFilterModal from '../components/branches/BranchesFilterModal';
import { BranchDeleteDialog } from '../components/branches/BranchDeleteDialog';
import type { BranchView } from '../types/Branches.types';
import { ComponentPermission } from '@/shared/components/component-permission';

const BranchesList = ({ embedded = false }: { embedded?: boolean }) => {
    const {
        branches,
        loading,
        pagination,
        search,
        filters,
        hasActiveFilters,
        handlePageChange,
        handleSizeChange,
        handleSearchChange,
        handleDeleteBranch,
        handleApplyFilter
    } = useBranches(); // Ensure useBranches exposes these

    const [isOpenFilterModal, setIsOpenFilterModal] = React.useState(false);
    const [branchToDelete, setBranchToDelete] = React.useState<BranchView | null>(null);
    const [isDeleting, setIsDeleting] = React.useState(false);

    const handleOpenFilterModal = () => setIsOpenFilterModal(true);
    const handleCloseFilterModal = () => setIsOpenFilterModal(false);

    // El botón de la fila abría el borrado directo: un clic accidental se
    // llevaba la sucursal sin vuelta atrás. Ahora pasa por BranchDeleteDialog,
    // que ya existía en el módulo.
    const handleConfirmDelete = async () => {
        if (!branchToDelete) return;
        setIsDeleting(true);
        await handleDeleteBranch(branchToDelete.id);
        setIsDeleting(false);
        setBranchToDelete(null);
    };

    // Botón de crear: arriba a la derecha en la pantalla suelta y, dentro de
    // Negocio (embedded), en la card de la tabla junto a los filtros.
    const createAction = (
        <>
            {/* El botón lleva a /settings/branches/create, ya protegida con
                branches.create: se reutiliza ese code para no ofrecer un
                botón que acaba en una pantalla bloqueada. */}
            <ComponentPermission codeIn={["branches.create"]}>
                <Button asChild className="gap-2">
                    <Link to="/settings/branches/create">
                        <Plus className="w-4 h-4" />
                        Crear Sucursal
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
                    <h1 className="text-2xl font-bold text-foreground">Listado de sucursales</h1>
                    {createAction}
                </div>
            )}

            {/* Branches Table */}
            <Card className="flex flex-col min-h-0 overflow-hidden">
                <CardHeader className="!p-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <BranchesFilterBar
                            search={search}
                            onSearchChange={handleSearchChange}
                            onOpen={handleOpenFilterModal}
                            hasActiveFilters={hasActiveFilters}
                        />
                        {embedded && createAction}
                    </div>
                </CardHeader>
                <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
                    <BranchesTable
                        branches={branches}
                        loading={loading}
                        pageSize={pagination.p_size}
                        onDeleteClick={setBranchToDelete}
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

            <BranchesFilterModal
                isOpen={isOpenFilterModal}
                onClose={handleCloseFilterModal}
                onApply={handleApplyFilter}
                filters={filters}
            />

            <BranchDeleteDialog
                open={!!branchToDelete}
                onOpenChange={(open) => !open && setBranchToDelete(null)}
                branch={branchToDelete}
                onConfirm={handleConfirmDelete}
                isDeleting={isDeleting}
            />
        </div>
    );
};

export default BranchesList;
