import { ListFilter, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import POSListFilterModal, { type ModalFilters } from "./POSListFilterModal";
import type { POSSessionUser } from "../types/POSList.types";
import { SearchInput } from "@/shared/components/search-input";

interface POSListFilterBarProps {
  search: string;
  onSearchChange: (text: string) => void;
  users: POSSessionUser[];
  appliedModalFilters: ModalFilters;
  onApplyModalFilters: (filters: ModalFilters) => void;
  onResetModalFilters: () => void;
}

export default function POSListFilterBar({
  search,
  onSearchChange,
  users,
  appliedModalFilters,
  onApplyModalFilters,
  onResetModalFilters,
}: POSListFilterBarProps) {
  const [open, setOpen] = useState(false);

  const hasActiveFilters = Object.values(appliedModalFilters).some((v) => v !== "");

  return (
    <>
      <div className="flex items-center gap-2">
        <SearchInput
          value={search}
          onSearch={onSearchChange}
          placeholder="Buscar sesiones..."
          className="w-[300px]"
        />
        <TooltipIconButton
          variant={hasActiveFilters ? "default" : "outline"}
          onClick={() => setOpen(true)}
          icon={<ListFilter className="w-4 h-4" />}
          label="Filtrar"
        />
      </div>

      <POSListFilterModal
        open={open}
        onOpenChange={setOpen}
        users={users}
        appliedFilters={appliedModalFilters}
        onApply={onApplyModalFilters}
        onReset={onResetModalFilters}
      />
    </>
  );
}
