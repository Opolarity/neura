import { useLearningTutorials } from "../hooks/useLearningTutorials";
import { useTutorialLink } from "../hooks/useTutorialLink";
import { LearningFilterBar } from "../components/learning/LearningFilterBar";
import { TutorialCard } from "../components/learning/TutorialCard";
import { LearningSkeleton } from "../components/learning/LearningSkeleton";
import { TutorialPlayerDialog } from "../components/learning/TutorialPlayerDialog";
import {
  LearningEmptyState,
  LearningErrorState,
  LearningNoResults,
} from "../components/learning/LearningStates";

/**
 * "Aprender": videos tutoriales que OPOLARITY publica para este ERP. Es una
 * opción del menú de usuario, como Tickets y Capacitaciones; requiere sesión
 * pero queda fuera del sistema de permisos.
 */
const LearningPage = () => {
  const {
    catalog,
    tutorials,
    loading,
    loaded,
    errorState,
    filters,
    hasActiveFilters,
    refetch,
    onSearchChange,
    onCategoryChange,
    onTagChange,
    clearFilters,
  } = useLearningTutorials();

  const { selected, openTutorial, closeTutorial } = useTutorialLink(
    catalog.tutorials,
    loaded && !loading && !errorState,
  );

  // La primera carga se ve con el buscador y las tarjetas en gris, no con un
  // «Cargando…» que tape la página.
  const firstLoad = loading && !loaded && !errorState;
  const isEmpty = loaded && catalog.tutorials.length === 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-foreground">Aprender</h1>
      </div>

      {firstLoad ? (
        <LearningSkeleton />
      ) : errorState ? (
        <LearningErrorState
          code={errorState.code}
          message={errorState.message}
          onRetry={refetch}
          retrying={loading}
        />
      ) : isEmpty ? (
        <LearningEmptyState />
      ) : (
        <>
          <LearningFilterBar
            filters={filters}
            categories={catalog.categories}
            tags={catalog.tags}
            onSearchChange={onSearchChange}
            onCategoryChange={onCategoryChange}
            onTagChange={onTagChange}
          />

          {tutorials.length === 0 ? (
            <LearningNoResults onClear={clearFilters} />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {tutorials.map((tutorial) => (
                <TutorialCard key={tutorial.id} tutorial={tutorial} onOpen={openTutorial} />
              ))}
            </div>
          )}

          {hasActiveFilters && tutorials.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {tutorials.length} de {catalog.tutorials.length} tutoriales
            </p>
          )}
        </>
      )}

      <TutorialPlayerDialog tutorial={selected} onClose={closeTutorial} />
    </div>
  );
};

export default LearningPage;
