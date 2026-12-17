import { useNavigate } from "react-router-dom";
import { formatDateTime } from "@/shared/utils/date";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableHeader,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { SkeletonCell, TableSkeletonRows } from "@/shared/components/table-loading";
import { Code, Edit, Eye, FileText, Loader2, Printer } from "lucide-react";
import type { InvoiceItem, InvoiceType } from "../../types/Invoices.types";
import { ComponentPermission } from "@/shared/components/component-permission";
import { useInvoicePrint } from "../../hooks/useInvoicePrint";

// Los de tipo "Comprobante" no se emiten a SUNAT, así que nunca tienen pdf_url:
// su PDF se genera en el cliente con el mismo ticket que usa el POS.
const INTERNAL_INVOICE_TYPE_CODE = "INV";

// Codes de la columna Acciones, en una constante para que la cabecera y la
// celda no puedan quedar con listas distintas y aparezca un th sin td o al
// revés.
const ACTION_CODES = [
  "invoices.view",
  "invoices.edit",
  "invoices.print",
  "invoices.download",
];

const COLUMN_COUNT = 11;

interface TableInvoicesProps {
  invoices: InvoiceItem[];
  loading: boolean;
  /** Tamaño de página elegido: cuántas filas de skeleton pintar. */
  pageSize: number;
  invoiceTypes?: InvoiceType[];
  /** Solo se consulta si el id está marcado: acumula comprobantes de otras páginas. */
  selected: { has: (id: number) => boolean };
  onToggleSelection: (invoice: InvoiceItem, checked: boolean) => void;
  /** Marca o desmarca los de esta página. */
  onToggleSelectAll: (checked: boolean) => void;
}

const downloadXml = (item: InvoiceItem) => {
  const link = document.createElement("a");
  link.href = item.xmlUrl!;
  link.download = `comprobante-${item.invoiceNumber || item.id}.xml`;
  document.body.appendChild(link);
  link.click();
  link.remove();
};

export default function InvoicesTable({
  invoices = [],
  loading,
  pageSize,
  invoiceTypes = [],
  selected,
  onToggleSelection,
  onToggleSelectAll,
}: TableInvoicesProps) {
  const navigate = useNavigate();
  const { printInvoice, printingId } = useInvoicePrint();

  // El listado solo trae el id del tipo; el code viene del catálogo para no
  // depender de ids en duro, que pueden diferir entre entornos.
  const internalTypeIds = new Set(
    invoiceTypes
      .filter((type) => type.code === INTERNAL_INVOICE_TYPE_CODE)
      .map((type) => type.id)
  );

  const selectedInPage = invoices.filter((i) => selected.has(i.id)).length;

  return (
    <div className="relative h-full">
      {/* Al recargar, el velo cubre solo las filas: la cabecera es sticky z-10 y va
          después en el DOM, así que queda por encima. */}
      {loading && invoices.length > 0 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">
              <Checkbox
                aria-label="Seleccionar los comprobantes de esta página"
                disabled={invoices.length === 0}
                checked={
                  selectedInPage === 0 ? false : selectedInPage === invoices.length ? true : "indeterminate"
                }
                onCheckedChange={(checked) => onToggleSelectAll(checked === true)}
              />
            </TableHead>
            <TableHead>ID</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Serie</TableHead>
            <TableHead>Orden</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead>Documento</TableHead>
            <TableHead>Total</TableHead>
            <TableHead>Fecha</TableHead>
            <TableHead>Estado</TableHead>
            {/* Se envuelve el th entero y no su texto: una celda vacía sigue
                ocupando su ancho y deja un hueco muerto. */}
            <ComponentPermission codeIn={ACTION_CODES}>
              <TableHead>Acciones</TableHead>
            </ComponentPermission>
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading && invoices.length === 0 ? (
            <TableSkeletonRows rows={pageSize}>
              <SkeletonCell variant="checkbox" />
              <SkeletonCell className="w-10" />
              <SkeletonCell />
              <SkeletonCell />
              <SkeletonCell className="w-10" />
              <SkeletonCell className="w-40" />
              <SkeletonCell />
              <SkeletonCell className="w-16" />
              <SkeletonCell />
              <SkeletonCell variant="badge" />
              <ComponentPermission codeIn={ACTION_CODES}>
                <SkeletonCell variant="actions" count={4} />
              </ComponentPermission>
            </TableSkeletonRows>
          ) : invoices.length === 0 ? (
            <TableRow>
              <TableCell colSpan={COLUMN_COUNT} className="text-center py-8 text-muted-foreground">
                No se encontraron comprobantes
              </TableCell>
            </TableRow>
          ) : (
            invoices.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <Checkbox
                    aria-label={`Seleccionar el comprobante ${item.id}`}
                    checked={selected.has(item.id)}
                    onCheckedChange={(checked) => onToggleSelection(item, checked === true)}
                  />
                </TableCell>
                <TableCell>{item.id}</TableCell>
                <TableCell>{item.invoiceTypeName}</TableCell>
                <TableCell>{item.taxSerie || "—"}</TableCell>
                <TableCell>{item.orderId || "—"}</TableCell>
                <TableCell>{item.clientName || "—"}</TableCell>
                <TableCell>{item.customerDocumentNumber || "—"}</TableCell>
                <TableCell>S/ {item.totalAmount.toFixed(2)}</TableCell>
                <TableCell>
                  {formatDateTime(item.createdAt)}
                </TableCell>
                <TableCell>
                  <Badge variant={item.declared ? "success" : "warning"}>
                    {item.declared ? "Declarado" : "Pendiente"}
                  </Badge>
                </TableCell>
                <ComponentPermission codeIn={ACTION_CODES}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <ComponentPermission codeIn={["invoices.view"]}>
                        <Button
                          variant="outline"
                          size="sm"
                          title="Ver el comprobante"
                          onClick={() => navigate(`/invoices/view/${item.id}`)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </ComponentPermission>
                      {!item.declared && (
                        <ComponentPermission codeIn={["invoices.edit"]}>
                          <Button
                            variant="outline"
                            size="sm"
                            title="Editar el comprobante"
                            onClick={() => navigate(`/invoices/edit/${item.id}`)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        </ComponentPermission>
                      )}
                      {internalTypeIds.has(item.invoiceTypeId) && (
                        <ComponentPermission codeIn={["invoices.print"]}>
                          <Button
                            variant="outline"
                            size="sm"
                            title="Imprimir PDF"
                            disabled={printingId === item.id}
                            onClick={() => printInvoice(item.id, { format: "configured" })}
                          >
                            {printingId === item.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Printer className="w-4 h-4" />
                            )}
                          </Button>
                        </ComponentPermission>
                      )}
                      {item.pdfUrl && (
                        <ComponentPermission codeIn={["invoices.print"]}>
                          <Button
                            variant="outline"
                            size="sm"
                            title="Ver PDF"
                            onClick={() => window.open(item.pdfUrl!, "_blank", "noopener,noreferrer")}
                          >
                            <FileText className="w-4 h-4" />
                          </Button>
                        </ComponentPermission>
                      )}
                      {item.xmlUrl && (
                        <ComponentPermission codeIn={["invoices.download"]}>
                          <Button
                            variant="outline"
                            size="sm"
                            title="Descargar XML"
                            onClick={() => downloadXml(item)}
                          >
                            <Code className="w-4 h-4" />
                          </Button>
                        </ComponentPermission>
                      )}
                    </div>
                  </TableCell>
                </ComponentPermission>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
