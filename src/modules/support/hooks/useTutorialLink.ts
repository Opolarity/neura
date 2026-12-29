import { useCallback, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { toast } from "@/shared/hooks/use-toast";
import type { LearningTutorial } from "../types/Learning.types";
import { TUTORIALS_PATH, tutorialPath } from "../utils/tutorialLink";

/**
 * Tutorial abierto según la URL (/support/aprender/<id>): así cada uno tiene su
 * propio link para compartir. Se busca en el catálogo completo, no en el
 * filtrado, para que un filtro no cierre el video.
 *
 * `ready` = el catálogo ya cargó sin error; antes no se sabe si el id existe.
 */
export function useTutorialLink(tutorials: LearningTutorial[], ready: boolean) {
  const { tutorialId } = useParams<{ tutorialId: string }>();
  const navigate = useNavigate();

  const selected = useMemo(
    () => (tutorialId ? tutorials.find((t) => t.id === tutorialId) ?? null : null),
    [tutorials, tutorialId],
  );

  const notFound = ready && !!tutorialId && !selected;

  useEffect(() => {
    if (!notFound) return;
    toast({
      title: "Tutorial no disponible",
      description: "Puede que se haya retirado o que no sea de este sistema.",
      variant: "warning",
    });
    navigate(TUTORIALS_PATH, { replace: true });
  }, [notFound, navigate]);

  return {
    selected,
    openTutorial: useCallback(
      (tutorial: LearningTutorial) => navigate(tutorialPath(tutorial.id)),
      [navigate],
    ),
    closeTutorial: useCallback(() => navigate(TUTORIALS_PATH, { replace: true }), [navigate]),
  };
}
