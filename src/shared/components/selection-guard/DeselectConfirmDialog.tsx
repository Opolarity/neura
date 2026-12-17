import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DeselectConfirmDialogProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeselectConfirmDialog = ({
  open,
  onCancel,
  onConfirm,
}: DeselectConfirmDialogProps) => (
  <AlertDialog
    open={open}
    onOpenChange={(isOpen) => {
      if (!isOpen) onCancel();
    }}
  >
    {/* El foco va al aviso, no a «Cancelar» (lo que hace Radix por defecto): si se abre al
        buscar con Enter, esa misma pulsación llegaba al botón y lo cerraba sin avisar. */}
    <AlertDialogContent
      className="focus:outline-none"
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        (event.currentTarget as HTMLElement).focus({ preventScroll: true });
      }}
    >
      <AlertDialogHeader>
        <AlertDialogTitle>Cambiar el listado</AlertDialogTitle>
        <AlertDialogDescription>
          Las líneas seleccionadas serán deseleccionadas, ¿quieres continuar?
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction onClick={onConfirm}>Continuar</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
