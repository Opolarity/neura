import { Link2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { toast } from "@/shared/hooks/use-toast";
import { tutorialUrl } from "../../utils/tutorialLink";

interface CopyTutorialLinkProps {
  tutorialId: string;
  /** `icon` para la tarjeta; `button`, con texto, para el reproductor. */
  display: "icon" | "button";
  className?: string;
}

/** Copia el link directo del tutorial. Quien lo abra necesita iniciar sesión. */
export const CopyTutorialLink = ({ tutorialId, display, className }: CopyTutorialLinkProps) => {
  const copy = async () => {
    const url = tutorialUrl(tutorialId);
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Enlace copiado" });
    } catch {
      toast({ title: "No se pudo copiar el enlace", description: url, variant: "destructive" });
    }
  };

  if (display === "icon") {
    return (
      <TooltipIconButton
        type="button"
        variant="outline"
        icon={<Link2 className="w-4 h-4" />}
        label="Copiar enlace"
        className={className}
        onClick={() => void copy()}
      />
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={className}
      onClick={() => void copy()}
    >
      <Link2 className="mr-2 h-4 w-4" />
      Copiar enlace
    </Button>
  );
};
