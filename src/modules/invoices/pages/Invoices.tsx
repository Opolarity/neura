import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card.tsx";
import InvoicesFilterBar from "../components/invoices/InvoicesFilterBar.tsx";
import InvoicesTable from "../components/invoices/InvoicesTable";
import { useInvoices } from "../hooks/useInvoices";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar.tsx";
import { useState } from "react";
import OrderSelectionModal from "../components/invoices/OrderSelectionModal";
import InvoicesHeader from "../components/invoices/InvoicesHeader.tsx";
import { DeselectConfirmDialog, useDeselectGuard } from "@/shared/components/selection-guard";

const Invoices = () => {
  const {
    invoices, loading, pagination, onPageChange, onPageSizeChange, activeFilters, applyFilters, clearFilters,
    hasActiveFilters, invoiceTypes, search, onSearchChange, selected, toggleSelection, toggleSelectAll,
    selectAllFiltered, selectingAll, clearSelection, exportToExcel, exportLoading,
  } = useInvoices();
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  // Buscar o filtrar con comprobantes marcados pide confirmación y los
  // desmarca; paginar conserva la selección.
  const { guard, dialogProps: deselectDialogProps } = useDeselectGuard();
  const guardSelection = (action: () => void) => guard(selected.size, clearSelection, action);

  return (
    <div className="h-full min-h-0 flex flex-col gap-4">
      <InvoicesHeader onOpenOrder = {()=>setIsOrderModalOpen(true)} />

      <OrderSelectionModal
        mode="create"
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
      />
      <Card className="flex flex-col min-h-0 overflow-hidden">
        <CardHeader className="!p-4">
          <InvoicesFilterBar
            activeFilters={activeFilters}
            onApply={(filters) => guardSelection(() => applyFilters(filters))}
            onClear={() => guardSelection(clearFilters)}
            hasActiveFilters={hasActiveFilters}
            invoiceTypes={invoiceTypes}
            search={search}
            // Solo se confirma si el texto cambia respecto al que ya está aplicado.
            onSearchChange={(value) =>
              value.trim() === search
                ? onSearchChange(value)
                : guardSelection(() => onSearchChange(value))
            }
            selectedCount={selected.size}
            totalCount={pagination.total}
            onSelectAllFiltered={selectAllFiltered}
            onClearSelection={clearSelection}
            selectingAll={selectingAll}
            onExport={exportToExcel}
            exportLoading={exportLoading}
            exportDisabled={loading || pagination.total === 0}
          />
        </CardHeader>
        <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
          <InvoicesTable
            invoices={invoices}
            loading={loading}
            pageSize={pagination.p_size}
            invoiceTypes={invoiceTypes}
            selected={selected}
            onToggleSelection={toggleSelection}
            onToggleSelectAll={toggleSelectAll}
          />
        </CardContent>
        <CardFooter className="!p-0">
          <PaginationBar
            pagination={pagination}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
          />
        </CardFooter>
      </Card>

      <DeselectConfirmDialog {...deselectDialogProps} />
    </div>
  );
};

export default Invoices;
