import { ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SkeletonBlock } from "@/shared/components/page-skeleton";
import { SkeletonCell, TableSkeletonRows } from "@/shared/components/table-loading";
import EditorDashboardHeader from "./EditorDashboardHeader";
import { SectionToolbar } from "./section-toolbar";

const SIN_CONTEOS = { all: 0, published: 0, draft: 0 };
const nada = () => {};

/**
 * El listado del editor mientras llegan los canales del ecommerce: el título,
 * las pestañas de sección y la tabla con su cabecera real, y en gris lo que
 * depende del canal (el selector, los conteos y las filas). Así se ve la
 * pantalla desde el primer momento, no un «Cargando…» que la tape.
 */
export default function EditorDashboardSkeleton({
  secciones,
  filas,
}: {
  /** Los nombres de las pestañas de sección, en su orden. */
  secciones: string[];
  /** Cuántas filas en gris: las mismas que pinta la tabla al cargar. */
  filas: number;
}) {
  return (
    <div className="h-full min-h-0 flex flex-col gap-4" aria-busy="true">
      <EditorDashboardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <SkeletonBlock className="h-10 w-[220px]" />
          <Button variant="outline" className="gap-2" disabled>
            <ExternalLink className="h-4 w-4" />
            Ver sitio
          </Button>
        </div>
      </EditorDashboardHeader>

      <Tabs value={secciones[0]} className="shrink-0 overflow-x-auto">
        <TabsList aria-label="Secciones del editor">
          {secciones.map((nombre) => (
            <TabsTrigger key={nombre} value={nombre} className="gap-2" disabled>
              {nombre}
              <SkeletonBlock className="h-3 w-3.5" />
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card className="flex flex-col min-h-0 overflow-hidden">
        <SectionToolbar
          status="all"
          onStatusChange={nada}
          counts={SIN_CONTEOS}
          search=""
          onSearchChange={nada}
          searchPlaceholder="Buscar por nombre o slug"
          loading
        />

        <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
          <Table className="min-w-[680px]">
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead className="w-[150px]">Estado</TableHead>
                <TableHead className="w-[170px]">Cambios</TableHead>
                <TableHead className="w-[190px] text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableSkeletonRows rows={filas}>
                <SkeletonCell variant="text" lines={2} className="w-40" />
                <SkeletonCell variant="badge" className="w-20" />
                <SkeletonCell variant="badge" className="w-24" />
                <SkeletonCell variant="actions" count={2} align="right" />
              </TableSkeletonRows>
            </TableBody>
          </Table>
        </CardContent>

        <CardFooter className="!p-0">
          <div className="w-full flex flex-row justify-center gap-2 p-4" aria-hidden="true">
            <SkeletonBlock className="h-10 w-28" />
            <SkeletonBlock className="h-10 w-64" />
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
