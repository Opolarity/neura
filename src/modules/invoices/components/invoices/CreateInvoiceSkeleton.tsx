import { FileText } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonBlock, SkeletonCard, SkeletonField } from "@/shared/components/page-skeleton";
import { SkeletonCell, TableSkeletonRows } from "@/shared/components/table-loading";

/**
 * Lo que se ve mientras llega el comprobante: las mismas Cards con sus títulos,
 * los campos en gris y la tabla de items con su cabecera real, en vez de un
 * spinner que tape la página. La cabecera y los botones los pinta la página.
 */
export default function CreateInvoiceSkeleton({ viewOnly }: { viewOnly: boolean }) {
  return (
    <>
      <SkeletonCard
        title={
          <span className="flex items-center gap-2 text-lg">
            <FileText className="h-5 w-5" />
            Datos del Comprobante
          </span>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 7 }, (_, i) => (
            <SkeletonField key={i} />
          ))}
        </div>
      </SkeletonCard>

      <Card aria-busy="true">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Items del Comprobante</CardTitle>
          {!viewOnly && <SkeletonBlock className="h-9 w-32" />}
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[200px]">Descripción</TableHead>
                  <TableHead className="w-[90px]">Cantidad</TableHead>
                  <TableHead className="w-[100px]">Unidad</TableHead>
                  <TableHead className="w-[120px]">P. unitario</TableHead>
                  <TableHead className="w-[100px]">Descuento</TableHead>
                  <TableHead className="w-[100px]">IGV</TableHead>
                  <TableHead className="w-[110px]">Total</TableHead>
                  {!viewOnly && <TableHead className="w-[50px]" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableSkeletonRows rows={2}>
                  <SkeletonCell className="h-10 w-full" />
                  <SkeletonCell className="h-10 w-full" />
                  <SkeletonCell className="h-10 w-full" />
                  <SkeletonCell className="h-10 w-full" />
                  <SkeletonCell className="h-10 w-full" />
                  <SkeletonCell className="w-12" />
                  <SkeletonCell className="w-14" />
                  {!viewOnly && <SkeletonCell variant="actions" count={1} />}
                </TableSkeletonRows>
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="flex items-center justify-end border-t pt-4" aria-hidden="true">
          <div className="flex flex-col items-end gap-2">
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-6 w-32" />
          </div>
        </CardFooter>
      </Card>
    </>
  );
}
