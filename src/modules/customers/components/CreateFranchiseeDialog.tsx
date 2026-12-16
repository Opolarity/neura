import type { FormEvent, KeyboardEvent } from "react";
import { Loader2, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateFranchisee } from "../hooks/useCreateFranchisee";

interface CreateFranchiseeDialogProps {
  open: boolean;
  onClose: () => void;
  /** Recibe el documento del franquiciado recién creado. */
  onCreated: (documentNumber: string) => void;
}

// Alta de un franquiciado que NO usa Neura. Primero se busca el documento: si ya
// es cliente se convierte, sin duplicarlo. La validación real la hace
// sp_create_franchisee_without_neura.
export const CreateFranchiseeDialog = ({
  open,
  onClose,
  onCreated,
}: CreateFranchiseeDialogProps) => {
  const {
    documentTypes,
    documentTypeId,
    documentType,
    documentNumber,
    documentValid,
    match,
    form,
    busy,
    isCompany,
    onlyDigits,
    alreadyDone,
    currentCode,
    code,
    canSave,
    changeDocumentType,
    changeDocumentNumber,
    changeField,
    search,
    save,
  } = useCreateFranchisee(open, onCreated);

  const saving = busy === "save";

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    save();
  };

  // Mientras no se busque, "Guardar" está desactivado y Enter no enviaría nada.
  const handleDocumentKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || match) return;
    event.preventDefault();
    search();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !saving && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nuevo franquiciado</DialogTitle>
          <DialogDescription>
            Para franquiciados que no usan Neura. No se les crea acceso al sistema.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[9rem_1fr]">
            <div className="space-y-2">
              <Label htmlFor="franchisee-document-type">Documento</Label>
              <Select
                value={documentTypeId}
                onValueChange={changeDocumentType}
                disabled={saving}
              >
                <SelectTrigger id="franchisee-document-type">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent>
                  {documentTypes.map((type) => (
                    <SelectItem key={type.id} value={String(type.id)}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="franchisee-document">Número</Label>
              <div className="flex gap-2">
                <Input
                  id="franchisee-document"
                  autoComplete="off"
                  inputMode={onlyDigits ? "numeric" : "text"}
                  maxLength={documentType?.maxLength}
                  value={documentNumber}
                  onChange={(event) => changeDocumentNumber(event.target.value)}
                  onKeyDown={handleDocumentKeyDown}
                  disabled={saving}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={search}
                  disabled={!documentValid || busy !== null}
                >
                  {busy === "search" ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="mr-2 h-4 w-4" />
                  )}
                  Buscar
                </Button>
              </div>
            </div>
          </div>

          {match?.kind === "existing" && (
            <div className="rounded-md border p-3 text-sm">
              <p className="font-medium">{match.fullName}</p>
              <p className="text-muted-foreground">
                {alreadyDone
                  ? `Ya es un franquiciado sin Neura (${currentCode}).`
                  : currentCode
                    ? `Ya tiene el código de franquiciado ${currentCode}. Al guardar se comprueba que no use Neura.`
                    : "Ya es cliente: pasará a ser franquiciado y conservará sus datos."}
              </p>
            </div>
          )}

          {match?.kind === "new" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="franchisee-name">{isCompany ? "Razón social" : "Nombres"}</Label>
                <Input
                  id="franchisee-name"
                  value={form.name}
                  onChange={(event) => changeField("name", event.target.value)}
                  disabled={saving}
                />
              </div>
              {!isCompany && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="franchisee-last-name">Primer apellido</Label>
                    <Input
                      id="franchisee-last-name"
                      value={form.lastName}
                      onChange={(event) => changeField("lastName", event.target.value)}
                      disabled={saving}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="franchisee-last-name2">Segundo apellido</Label>
                    <Input
                      id="franchisee-last-name2"
                      value={form.lastName2}
                      onChange={(event) => changeField("lastName2", event.target.value)}
                      disabled={saving}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {match && !alreadyDone && !currentCode && (
            <div className="space-y-2">
              <Label htmlFor="franchisee-store">Nombre de la tienda</Label>
              <Input
                id="franchisee-store"
                placeholder="Ej.: Devas Huánuco"
                maxLength={60}
                value={form.storeName}
                onChange={(event) => changeField("storeName", event.target.value)}
                disabled={saving}
              />
              <p className="text-xs text-muted-foreground">
                {code ? `Código: ${code}` : "Incluye la ciudad si tiene más de una tienda."}
              </p>
            </div>
          )}

          {match && !alreadyDone && (match.kind === "new" || !match.email) && (
            <div className="space-y-2">
              <Label htmlFor="franchisee-email">Correo (opcional)</Label>
              <Input
                id="franchisee-email"
                type="email"
                value={form.email}
                onChange={(event) => changeField("email", event.target.value)}
                disabled={saving}
              />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!canSave}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
