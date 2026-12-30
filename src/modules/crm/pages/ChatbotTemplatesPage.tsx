import { useState } from "react";
import { ListFilter } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/modules/auth";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import ChatbotTemplatesHeader from "../components/chatbot-templates/ChatbotTemplatesHeader";
import ChatbotTemplatesTable from "../components/chatbot-templates/ChatbotTemplatesTable";
import ChatbotTemplateFormDialog from "../components/chatbot-templates/ChatbotTemplateFormDialog";
import ChatbotTemplateDeleteDialog from "../components/chatbot-templates/ChatbotTemplateDeleteDialog";
import ChatbotTemplatesFilterModal from "../components/chatbot-templates/ChatbotTemplatesFilterModal";
import { useChatbotTemplates } from "../hooks/useChatbotTemplates";
import type { ChatbotTemplate, ChatbotTemplateOrder } from "../types/chatbotTemplates.types";
import { SearchInput } from "@/shared/components/search-input";

/**
 * T-902. Los textos fijos del chatbot de WhatsApp. En las del sistema solo se
 * edita el texto: los nombres los usa el código del bot. T-917: etiquetas (una
 * principal y extras), filtro por etiqueta en el pop-up de siempre y plantillas nuevas creadas
 * desde acá. T-1278: filtro por creador y orden por fechas. T-922: se elimina cualquiera que no esté bloqueada; si el bot la
 * usaba para algo (rol), ese mensaje lo redacta él. Solo admin (lo exigen también los SP).
 */
export default function ChatbotTemplatesPage() {
  const { isAdmin } = useAuth();
  const {
    loading,
    saving,
    rows,
    search,
    onSearchChange,
    tags,
    creators,
    filters,
    onFiltersChange,
    order,
    onOrderChange,
    withoutTopic,
    pagination,
    onPageChange,
    onPageSizeChange,
    save,
    create,
    remove,
  } = useChatbotTemplates(isAdmin);
  const [editing, setEditing] = useState<ChatbotTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<ChatbotTemplate | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  const hasActiveFilters = !!filters.tag || filters.createdBy.length > 0;

  if (!isAdmin) {
    return (
      <div className="h-full min-h-0 flex flex-col gap-4">
        <ChatbotTemplatesHeader />
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Solo un administrador puede editar las plantillas del chatbot.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 flex flex-col gap-4">
      <ChatbotTemplatesHeader onCreate={() => setCreating(true)} />

      <Card className="flex flex-col min-h-0 overflow-hidden">
        <CardHeader className="!p-4">
          <div className="flex flex-wrap gap-2">
            <SearchInput
              value={search}
              onSearch={onSearchChange}
              placeholder="Buscar por nombre o texto..."
              className="w-full max-w-sm"
            />
            <TooltipIconButton
              onClick={() => setFilterOpen(true)}
              variant={hasActiveFilters ? "default" : "outline"}
              icon={<ListFilter className="w-4 h-4" />}
              label="Filtrar"
            />
            <Select value={order} onValueChange={(value) => onOrderChange(value as ChatbotTemplateOrder)}>
              <SelectTrigger className="w-auto" aria-label="Ordenar por">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Nombre (A-Z)</SelectItem>
                <SelectItem value="created-desc">Creación más reciente</SelectItem>
                <SelectItem value="created-asc">Creación más antigua</SelectItem>
                <SelectItem value="edited-desc">Edición más reciente</SelectItem>
                <SelectItem value="edited-asc">Edición más antigua</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
          <ChatbotTemplatesTable
            rows={rows}
            loading={loading}
            pageSize={pagination.p_size}
            searching={!!search.trim() || hasActiveFilters}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
        </CardContent>
        <CardFooter className="!p-0">
          <PaginationBar pagination={pagination} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} />
        </CardFooter>
      </Card>

      <ChatbotTemplateFormDialog
        template={editing}
        creating={creating}
        saving={saving}
        tagOptions={tags.filter((g) => !g.is_jev).map((g) => g.name)}
        onOpenChange={(open) => {
          if (open) return;
          setEditing(null);
          setCreating(false);
        }}
        onSave={save}
        onCreate={create}
      />

      <ChatbotTemplatesFilterModal
        tags={tags}
        withoutTopic={withoutTopic}
        creators={creators}
        filters={filters}
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={(next) => {
          onFiltersChange(next);
          setFilterOpen(false);
        }}
      />

      <ChatbotTemplateDeleteDialog
        template={deleting}
        deleting={saving}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={async () => {
          if (deleting && (await remove(deleting))) setDeleting(null);
        }}
      />
    </div>
  );
}
