import { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableSkeletonRows } from "@/shared/components/table-loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SquarePen, Trash } from "lucide-react";
import { usePriceList } from "../hooks/usePriceList";
import { PriceListEditDialog } from "../components/PriceListEditDialog";
import type { PriceListItem } from "../types/PriceList.types";

const PriceListPage = () => {
  const { priceLists, loading, refetch } = usePriceList();
  const [editingItem, setEditingItem] = useState<PriceListItem | null>(null);

  return (
    <div className="p-6">
      {/* Header */}
      <h1 className="text-2xl font-bold text-foreground mb-6">Listas de precios</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Listado</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <TableLoadingArea loading={loading} rowCount={priceLists.length} className="h-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">ID</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead className="text-center">Ubicación</TableHead>
                  <TableHead className="text-center">Web</TableHead>
                  <TableHead className="text-center w-28">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && priceLists.length === 0 ? (
                  <TableSkeletonRows rows={10}>
                    <SkeletonCell className="w-10" />
                    <SkeletonCell className="w-40" />
                    <SkeletonCell />
                    <SkeletonCell align="center" />
                    <SkeletonCell variant="badge" align="center" />
                    <SkeletonCell variant="actions" count={2} align="center" />
                  </TableSkeletonRows>
                ) : priceLists.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                      No se encontraron listas de precios
                    </TableCell>
                  </TableRow>
                ) : (
                  priceLists.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-muted-foreground">
                        {item.id}
                      </TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>
                        {item.code ? (
                          <code className="text-xs bg-muted px-2 py-1 rounded">
                            {item.code}
                          </code>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">{item.location}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={item.web ? "default" : "secondary"}>
                          {item.web ? "Sí" : "No"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            title="Editar el precio"
                            onClick={() => setEditingItem(item)}
                          >
                            <SquarePen className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            title="Eliminar el precio"
                            onClick={() => {}}
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableLoadingArea>
        </CardContent>
      </Card>

      <PriceListEditDialog
        item={editingItem}
        open={!!editingItem}
        onOpenChange={(open) => !open && setEditingItem(null)}
        onSaved={() => {
          setEditingItem(null);
          refetch();
        }}
      />
    </div>
  );
};

export default PriceListPage;
