import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';

import { useAuth } from '@/modules/auth';
import { useAccounts } from '../hooks/useAccounts';
import { AccountAccessDialog } from '../components/AccountAccessDialog';
import { CreateFranchiseeDialog } from '../components/CreateFranchiseeDialog';
import type { Account } from '../types/accounts.types';
import { AccountsFilterBar } from '../components/AccountsFilterBar';
import { AccountsTable } from '../components/AccountsTable';
import { AccountFilterModal } from '../components/AccountFilterModal';
import PaginationBar from '@/shared/components/pagination-bar/PaginationBar';

const AccountsList = () => {
    const navigate = useNavigate();

    const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
    const [accessAccount, setAccessAccount] = useState<Account | null>(null);
    const { permissionCodes } = useAuth();
    const canAccountAccess = permissionCodes.includes('customers.account_access');
    const [isFranchiseeOpen, setIsFranchiseeOpen] = useState(false);
    const canCreateFranchisee = permissionCodes.includes('sales_franchise.create');

    const {
        accounts,
        pagination,
        loading,
        search,
        order,
        filters,
        hasActiveFilters,
        handleOrderChange,
        handleSearchChange,
        handleFiltersChange,
        handlePageChange,
        handlePageSizeChange,
        clearFilters,
    } = useAccounts();


    const handleOpenFilterModal = () => {
        setIsFilterModalOpen(true);
    };

    // Se busca su documento para que quede a la vista: la lista va por monto
    // gastado y uno nuevo saldría en la última página.
    const handleFranchiseeCreated = (documentNumber: string) => {
        setIsFranchiseeOpen(false);
        clearFilters();
        handleSearchChange(documentNumber);
    };

    return (
        <div className="h-full min-h-0 flex flex-col gap-4">
            <AccountFilterModal
                filters={filters}
                isOpen={isFilterModalOpen}
                onClose={() => setIsFilterModalOpen(false)}
                onApply={handleFiltersChange}
                onClear={clearFilters}
            />
            <AccountAccessDialog
                account={accessAccount}
                onClose={() => setAccessAccount(null)}
            />
            <CreateFranchiseeDialog
                open={isFranchiseeOpen}
                onClose={() => setIsFranchiseeOpen(false)}
                onCreated={handleFranchiseeCreated}
            />
            {/* Header */}
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-foreground">Lista de clientes</h1>
                {canCreateFranchisee && (
                    <Button onClick={() => setIsFranchiseeOpen(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        Nuevo franquiciado
                    </Button>
                )}
            </div>

            {/* Tabla */}
            <Card className="flex flex-col min-h-0 overflow-hidden">

                <CardHeader className="!p-4">
                    {/* Barra de búsqueda */}
                    <AccountsFilterBar
                        search={search}
                        order={order}
                        onSearchChange={handleSearchChange}
                        onOpen={handleOpenFilterModal}
                        hasActiveFilters={hasActiveFilters}
                        handleOrderChange={handleOrderChange}
                    />
                </CardHeader>


                <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
                    <AccountsTable
                        accounts={accounts}
                        loading={loading}
                        onAccountAccess={canAccountAccess ? setAccessAccount : undefined}
                    />
                </CardContent>

                {/* Paginación */}
                <CardFooter className="!p-0">
                    <PaginationBar
                        pagination={pagination}
                        onPageChange={handlePageChange}
                        onPageSizeChange={handlePageSizeChange}
                    />
                </CardFooter>
            </Card>
        </div>
    );
};

export default AccountsList;
