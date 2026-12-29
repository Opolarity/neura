import { useEffect, useMemo, useState } from "react";
import { Loader2, ShoppingCart } from "lucide-react";
import { toast } from "@/shared/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createSupplierQuotationApi } from "@/modules/quotations/services/Quotations.service";
import { supplierOptionsApi } from "../../services/materials.service";
import { SupplierOption } from "../../types/materials.types";
import { MaterialRequirementRow } from "../../types/materialRequirement.types";

interface MaterialPurchaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productionOrderId: number;
  /** OP-0028. Va en la descripción de la cotización. */
  orderCode: string | null;
  /** Los materiales del requerimiento, TODOS: los que faltan vienen marcados. */
  materials: MaterialRequirementRow[];
  /**
   * Todos marcados al abrir, en vez de solo los que faltan.
   *
   * Es lo que usa el boton de cada fila del requerimiento: si se pide comprar
   * ESE material, viene elegido -- aunque hoy alcance, que es justo cuando se
   * repone.
   */
  marcarTodo?: boolean;
  onCreated: () => void;
}

/** Lo que se pide de un material, editable. */
interface Linea {
  marcado: boolean;
  cantidad: string;
  supplierId: number | null;
}

const fmt = (value: number) =>
  new Intl.NumberFormat("es-PE", { maximumFractionDigits: 3 }).format(value);

/**
 * Comprar lo que falta, desde la explosión.
 *
 * Aquí no hay «orden de compra» como entidad aparte: en este ERP comprar
 * material ES un servicio con `material_id` dentro de una cotización, y al
 * recibirlo el stock entra por el mismo camino que cualquier otro servicio.
 * Por eso lo que sale de aquí son cotizaciones, no un documento nuevo.
 *
 * ## El alta es mínima
 *
 * Solo se elige el material, la cantidad y el proveedor; la cotización nace
 * «En cotización». El precio, la moneda, la condición de pago, la fecha y las
 * notas se ponen DESPUÉS, al cotizar la compra (botón «Recibir» de la fila de
 * compras). Pedirlos aquí hacía un diálogo largo para datos que todavía no se
 * conocen al momento de pedir el precio.
 *
 * ## El proveedor va por MATERIAL
 *
 * Cada línea arranca con el proveedor de la ficha del material —a quien se le
 * compra siempre— y se puede cambiar. Al confirmar, las líneas se AGRUPAN por
 * proveedor: si todas coinciden sale una cotización, y si no, una por cada
 * uno. No es un capricho de la pantalla: `supplier_service_quotations` tiene
 * UN `supplier_id`. Una cotización con dos proveedores no existe en el modelo.
 */
export const MaterialPurchaseDialog = ({
  open,
  onOpenChange,
  productionOrderId,
  orderCode,
  materials,
  marcarTodo = false,
  onCreated,
}: MaterialPurchaseDialogProps) => {
  const [lineas, setLineas] = useState<Record<number, Linea>>({});
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // TODOS los materiales de la orden, no solo los que faltan.
  //
  // Antes solo salían los que no alcanzaban, para no comprar lo que ya está en
  // almacén. Pero eso decidía por el usuario: si de paso quiere reponer un
  // material que hoy alcanza, tenía que salir a Cotizaciones y armarla a mano.
  //
  // La protección no se pierde, cambia de sitio: los que faltan vienen
  // marcados y con su cantidad puesta; el resto viene desmarcado y en blanco,
  // así que comprar de más es una decisión que hay que tomar, no algo que pase
  // por no mirar.
  const comprables = materials;

  useEffect(() => {
    if (!open) return;

    let cancelado = false;
    setLoading(true);

    // El proveedor que se propone es el de la VARIACIÓN, que ya viene en el
    // requerimiento: el Negro y el Blanco pueden venir de sitios distintos.
    supplierOptionsApi(null)
      .then((lista: SupplierOption[]) => {
        if (cancelado) return;
        setSuppliers(lista);
        setLineas(
          Object.fromEntries(
            comprables.map((material) => [
              material.materialVariationId,
              {
                // Marcado solo lo que falta: el diálogo se abre para cubrir el
                // faltante, y lo demás está ahí por si de paso hace falta.
                marcado: marcarTodo || material.missing > 0,
                // Lo que falta, y si no falta nada la cantidad la pone quien
                // compra: reponer no tiene un numero evidente.
                cantidad: material.missing > 0 ? String(material.missing) : "",
                supplierId: material.supplierId,
              },
            ])
          )
        );
      })
      .catch(() => {
        if (!cancelado) {
          toast({
            title: "No se pudieron cargar los proveedores",
            variant: "destructive",
          });
        }
      })
      .finally(() => {
        if (!cancelado) setLoading(false);
      });

    return () => {
      cancelado = true;
    };
    // Al abrir. Los materiales no cambian mientras el diálogo está abierto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const setLinea = (variationId: number, cambio: Partial<Linea>) =>
    setLineas((prev) => ({
      ...prev,
      [variationId]: { ...prev[variationId], ...cambio },
    }));

  const elegidas = comprables.filter(
    (material) => lineas[material.materialVariationId]?.marcado
  );

  /** Cuántas cotizaciones van a salir: una por proveedor distinto. */
  const porProveedor = useMemo(() => {
    const mapa = new Map<number, MaterialRequirementRow[]>();
    elegidas.forEach((material) => {
      const supplierId = lineas[material.materialVariationId]?.supplierId;
      if (supplierId == null) return;
      const grupo = mapa.get(supplierId);
      if (grupo) grupo.push(material);
      else mapa.set(supplierId, [material]);
    });
    return mapa;
  }, [elegidas, lineas]);

  const sinProveedor = elegidas.filter(
    (material) => lineas[material.materialVariationId]?.supplierId == null
  );

  /** Para crear basta con materiales marcados y todos con proveedor. */
  const puedeGuardar =
    elegidas.length > 0 && sinProveedor.length === 0 && !saving && !loading;

  const handleSubmit = async () => {
    if (!puedeGuardar) return;

    setSaving(true);
    try {
      // Una cotización por proveedor, en serie: si la segunda falla, la
      // primera YA está creada. Se avisa con el número real en vez de dejar
      // creer que no entró ninguna.
      let creadas = 0;
      for (const [supplierId, delProveedor] of porProveedor) {
        await createSupplierQuotationApi({
          supplier_id: supplierId,
          subject: `Materiales${orderCode ? ` - ${orderCode}` : ""}`,
          // El precio y lo pactado (moneda, condición, fecha, notas) se ponen
          // DESPUÉS, al cotizar: la compra nace «En cotización». La moneda
          // arranca en soles y se cambia ahí si hace falta.
          request_description: null,
          currency: "PEN",
          payment_terms: null,
          services: delProveedor.map((material) => ({
            description: material.materialName,
            supplier_class_id: null,
            material_id: material.materialId,
            material_variation_id: material.materialVariationId,
            production_order_id: productionOrderId,
            quantity: Number(lineas[material.materialVariationId]?.cantidad || 0),
            price: null,
            price_includes_tax: null,
            measurement_unit: material.measurementUnit || null,
            promised_date: null,
          })),
        });
        creadas += 1;
      }

      toast({
        title:
          creadas === 1
            ? "Cotización creada"
            : `${creadas} cotizaciones creadas`,
        description: "Una por proveedor, con un servicio por material.",
      });
      onCreated();
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "No se pudieron crear todas las cotizaciones",
        description:
          error instanceof Error
            ? error.message
            : "Revisa cuáles entraron antes de repetir.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Alto TOPE y columna: el cuerpo rueda por dentro y la cabecera y el
          pie se quedan fijos. */}
      <DialogContent className="flex max-h-[90vh] w-[calc(100vw-2rem)] flex-col overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Comprar material</DialogTitle>
          <DialogDescription>
            Vienen marcados los que no alcanzan, con su faltante puesto; los
            demás están por si de paso hace falta reponer. Marca lo que quieras
            y elige proveedor: sale una cotización por proveedor. El precio y
            las condiciones se ponen al cotizar; al recibirla, el stock entra
            solo.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
          {loading ? (
            <div className="text-muted-foreground flex items-center gap-2 py-8 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando proveedores...
            </div>
          ) : comprables.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center text-sm">
              La orden todavía no tiene materiales que comprar.
            </p>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <div className="divide-y rounded-md border">
                <div className="text-muted-foreground grid grid-cols-[1.5rem_1fr_7rem_14rem] items-center gap-3 px-3 py-2 text-xs">
                  <span />
                  <span>Material</span>
                  <span className="text-right">Cantidad</span>
                  <span>Proveedor</span>
                </div>

                {comprables.map((material) => {
                  const linea = lineas[material.materialVariationId];
                  return (
                    <div
                      key={material.materialVariationId}
                      className="grid grid-cols-[1.5rem_1fr_7rem_14rem] items-center gap-3 px-3 py-2"
                    >
                      <Checkbox
                        checked={linea?.marcado ?? false}
                        onCheckedChange={(value) =>
                          setLinea(material.materialVariationId, {
                            marcado: value === true,
                          })
                        }
                        aria-label={`Comprar ${material.materialName}`}
                      />

                      <div className="min-w-0">
                        <div
                          className="truncate text-sm"
                          title={material.materialName}
                        >
                          {material.materialName}
                        </div>
                        <div className="text-muted-foreground text-xs">
                          {/* «Faltan 0» no es una frase: el que alcanza lo dice
                              con palabras. */}
                          {material.missing > 0
                            ? `Faltan ${fmt(material.missing)} ${material.measurementUnit}`
                            : "Alcanza"}
                          {/* «En almacén» a secas mentía desde que hay
                              almacenes de taller: decía que el material estaba
                              a mano cuando parte de ese saldo ya se había
                              mandado. Se dice dónde está, y solo cuando hay
                              algo fuera. */}
                          {` · en almacén ${fmt(material.stockOwn)} ${material.measurementUnit}`}
                          {material.stockAtSuppliers > 0 &&
                            ` · en talleres ${fmt(material.stockAtSuppliers)} ${material.measurementUnit}`}
                        </div>
                      </div>

                      <Input
                        type="number"
                        min="0"
                        step="0.001"
                        className="h-8 text-right"
                        value={linea?.cantidad ?? ""}
                        onChange={(e) =>
                          setLinea(material.materialVariationId, {
                            cantidad: e.target.value,
                          })
                        }
                        aria-label={`Cantidad de ${material.materialName}`}
                      />

                      <Select
                        value={
                          linea?.supplierId != null
                            ? String(linea.supplierId)
                            : ""
                        }
                        onValueChange={(value) =>
                          setLinea(material.materialVariationId, {
                            supplierId: Number(value),
                          })
                        }
                      >
                        <SelectTrigger className="h-8">
                          <SelectValue placeholder="Elegir proveedor" />
                        </SelectTrigger>
                        <SelectContent>
                          {suppliers.map((supplier) => (
                            <SelectItem
                              key={supplier.id}
                              value={String(supplier.id)}
                            >
                              {supplier.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-sm">
            {/* Cuántos documentos van a salir, antes de pulsar: es lo que
                sorprende si no se dice -- una cotización no puede tener dos
                proveedores. */}
            {elegidas.length > 0 && (
              <Badge variant="secondary">
                {porProveedor.size === 1
                  ? "1 cotización"
                  : `${porProveedor.size} cotizaciones`}{" "}
                · {elegidas.length}{" "}
                {elegidas.length === 1 ? "material" : "materiales"}
              </Badge>
            )}
            {sinProveedor.length > 0 && (
              <span className="text-destructive text-xs">
                {sinProveedor.length}{" "}
                {sinProveedor.length === 1
                  ? "material sin proveedor"
                  : "materiales sin proveedor"}
                : elígelo o desmárcalo.
              </span>
            )}
          </div>
        </div>

        <DialogFooter className="shrink-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={!puedeGuardar} className="gap-2">
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShoppingCart className="h-4 w-4" />
            )}
            Crear la orden
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default MaterialPurchaseDialog;
