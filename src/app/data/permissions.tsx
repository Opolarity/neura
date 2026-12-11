import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import SiteEditorTabsPage from "@/modules/ecommerce/pages/SiteEditorTabsPage";
import Products from "@/modules/products/pages/ProductsPage";
import AddProduct from "@/modules/products/pages/AddProduct";
import ProductCosts from "@/modules/products/pages/ProductCostsPage";
import ClassificationsPage from "@/modules/products/pages/ClassificationsPage";
import { CLASSIFICATION_CODES, classificationPath } from "@/modules/products/utils/classifications";

import Inventory from "@/modules/inventory/pages/Inventory";
import InventoryMovements from "@/modules/inventory/pages/Movements";
import CreateMovement from "@/modules/inventory/pages/CreateMovement";
import MovementRequests from "@/modules/inventory/pages/MovementRequests";
import CreateMovementRequest from "@/modules/inventory/pages/CreateMovementRequest";
import EditMovementRequest from "@/modules/inventory/pages/EditMovementRequest";
import CreateSendMovement from "@/modules/inventory/pages/CreateSendMovement";

import BarcodesPage from "@/modules/barcodes/pages/BarcodesPage";

import AccountsList from "@/modules/customers/pages/AccountsList";
import CustomerPoints from "@/modules/customers/pages/CustomerPoints";
import CustomerPointsMovements from "@/modules/customers/pages/CustomerPointsMovements";
import CustomerLevels from "@/modules/customers/pages/CustomerLevels";

import Sales from "@/modules/sales/pages/Sales";
import FranchiseProducts from "@/modules/sales/pages/FranchiseProducts";
import FranchiseStock from "@/modules/sales/pages/FranchiseStock";
import FranchiseReconciliation from "@/modules/sales/pages/FranchiseReconciliation";
import FranchisePendingReception from "@/modules/sales/pages/FranchisePendingReception";
import FranchisePriceRules from "@/modules/sales/pages/FranchisePriceRules";
import CreateSale from "@/modules/sales/pages/CreateSale";
import SalesPOS from "@/modules/sales/pages/POS";
import CreateShipping from "@/modules/sales/pages/CreateShipping";

import POSList from "@/modules/pos/pages/POSList";

import Returns from "@/modules/returns/pages/Returns";
import CreateReturn from "@/modules/returns/pages/CreateReturn";
import EditReturn from "@/modules/returns/pages/EditReturn";

import PriceRulesPage from "@/modules/discounts/pages/PriceRulesPage";
import PriceRuleFormPage from "@/modules/discounts/pages/PriceRuleFormPage";
import BirthdayNotification from "@/modules/discounts/pages/BirthdayNotification";

import MovementsPage from "@/modules/movements/pages/MovementsPage";
import AuditLogPage from "@/modules/audit/pages/AuditLogPage";
import AddMovementPage from "@/modules/movements/pages/AddMovementPage";

import Invoices from "@/modules/invoices/pages/Invoices";
import CreateInvoice from "@/modules/invoices/pages/CreateInvoice";
import InvoiceSeriesPage from "@/modules/settings/pages/InvoiceSeriesPage";
import InvoiceSeriesFormPage from "@/modules/settings/pages/InvoiceSeriesFormPage";

import ReportsSalesPage from "@/modules/reports/pages/SalesPage";
import ReportsProductsPage from "@/modules/reports/pages/ProductsPage";
import ReportsStockPage from "@/modules/reports/pages/StockPage";
import ReportsReturnsPage from "@/modules/reports/pages/ReturnsPage";
import ReportsMovementsPage from "@/modules/reports/pages/MovementsPage";
import ReportsClientsPage from "@/modules/reports/pages/ClientsPage";
import PriceRulesReportPage from "@/modules/reports/pages/PriceRulesReportPage";
import ReportsSellersPage from "@/modules/reports/pages/SellersPage";

import BusinessPage from "@/modules/settings/pages/BusinessPage";
import CommercialPage from "@/modules/settings/pages/CommercialPage";
import { BUSINESS_EXTRA_CODES } from "@/modules/settings/utils/businessTabs";
import { COMMERCIAL_CODES } from "@/modules/settings/utils/commercialTabs";
import CreateWarehouses from "@/modules/settings/pages/CreateWarehouses";
import CreateBranch from "@/modules/settings/pages/CreateBranch";
import CreateUser from "@/modules/settings/pages/CreateUser";
import UsersList from "@/modules/settings/pages/UsersList";
import RolesList from "@/modules/settings/pages/RolesList";
import CreateRole from "@/modules/settings/pages/CreateRole";
import CreateOrderChannelType from "@/modules/settings/pages/CreateOrderChannelType";

import MassiveEditPage from "@/modules/ecommerce/pages/MassiveEditPage";
import ReclamacionesPage from "@/modules/ecommerce/pages/ReclamacionesPage";
import ReclamacionViewPage from "@/modules/ecommerce/pages/ReclamacionViewPage";
import CrmInboxPage from "@/modules/crm/pages/InboxPage";
import CrmBoardPage from "@/modules/crm/pages/BoardPage";
import CrmChannelsPage from "@/modules/crm/pages/ChannelsPage";
import CrmCostsPage from "@/modules/crm/pages/CostsPage";
import CrmMessagingChannelsPage from "@/modules/crm/pages/MessagingChannelsPage";
import CrmChatbotTemplatesPage from "@/modules/crm/pages/ChatbotTemplatesPage";
import CrmChatbotConsiderationsPage from "@/modules/crm/pages/ChatbotConsiderationsPage";
// Modulo Produccion. El `code` del grupo se queda en "suppliers" igual que en
// el origen: es estructural --no se compara contra los permisos-- y cambiarlo
// solo seria ruido.
import ExplosionsList from "@/modules/suppliers/pages/ExplosionsList";
import ExplosionDetail from "@/modules/suppliers/pages/ExplosionDetail";
import ProductionOrdersList from "@/modules/suppliers/pages/ProductionOrdersList";
import ProductionOrderDetail from "@/modules/suppliers/pages/ProductionOrderDetail";
import MasterPlan from "@/modules/suppliers/pages/MasterPlan";
import PaymentsAndCollections from "@/modules/suppliers/pages/PaymentsAndCollections";
import MaterialsList from "@/modules/suppliers/pages/MaterialsList";
import MaterialDetail from "@/modules/suppliers/pages/MaterialDetail";
import MaterialInventory from "@/modules/suppliers/pages/MaterialInventory";
import MaterialMovements from "@/modules/suppliers/pages/MaterialMovements";
import MaterialDispatchCreate from "@/modules/suppliers/pages/MaterialDispatchCreate";
import ProcessesList from "@/modules/suppliers/pages/ProcessesList";
import ProcessGroupsList from "@/modules/suppliers/pages/ProcessGroupsList";
import MaterialClassesList from "@/modules/suppliers/pages/MaterialClassesList";
import MaterialAttributesList from "@/modules/suppliers/pages/MaterialAttributesList";
import SuppliersList from "@/modules/suppliers/pages/SuppliersList";
import Quotations from "@/modules/quotations/pages/Quotations";
import NewQuotation from "@/modules/quotations/pages/NewQuotation";
import QuotationDetail from "@/modules/quotations/pages/QuotationDetail";
import AttendancePage from "@/modules/attendance/pages/AttendancePage";
import TimesheetPage from "@/modules/attendance/pages/TimesheetPage";
import HolidaysPage from "@/modules/attendance/pages/HolidaysPage";
import SchedulesPage from "@/modules/attendance/pages/SchedulesPage";
import PointsPage from "@/modules/attendance/pages/PointsPage";
import DevicesPage from "@/modules/attendance/pages/DevicesPage";
import PaymentsPage from "@/modules/attendance/pages/PaymentsPage";
import {
  LayoutGrid,
  Tag,
  ShoppingCart,
  Banknote,
  FileText,
  Calendar,
  Settings,
  Contact,
  MessagesSquare,
  Factory,
  Clock,
  type LucideIcon,
} from "lucide-react";
import type { TenantSubscription } from "@/modules/auth/types";

interface ComponentPermission {
  code: string;
  name: string;
}
interface WithNode<T> extends ComponentPermission {
  node: T[];
}
interface RoutePermission extends WithNode<ComponentPermission> {
  path: string;
  element: ReactNode;
  // Obligatorio: decide si la ruta aparece en el sidebar. Antes se deducía del
  // path (las que tenían `:` no se mostraban), ahora es explícito.
  showSidebar: boolean;
  // Lienzo propio: la ruta se monta a pantalla completa, fuera del
  // DashboardLayout (sin sidebar ni header del ERP), y el sidebar la abre en
  // una pestaña nueva. Hoy solo los chats del CRM (CrmCanvasLayout).
  canvas?: boolean;
  // Una opción que agrupa varias pantallas (Clasificaciones) se ve y se abre si
  // el usuario tiene `code` o CUALQUIERA de estos codes. Así no hace falta un
  // permiso nuevo en la BD ni reasignar roles.
  codeIn?: readonly string[];
}
interface SubModulePermission extends WithNode<RoutePermission> { }
interface ModulePermission extends WithNode<SubModulePermission> {
  icon: LucideIcon;
}

export const APP_PERMISSIONS_CONFIG = [
  {
    name: "Productos",
    icon: Tag,
    code: "products",
    node: [
      {
        code: "products.group", name: "Productos", node: [
          { name: "Lista de productos", path: "/products", code: "products.list", element: <Products />, showSidebar: true, node: [] },
          // Fuera del menú: se crea desde el botón de la lista de productos.
          { name: "Crear producto", path: "/products/add", code: "products.create", element: <AddProduct key="add" />, showSidebar: false, node: [] },
          { name: "Editar producto", path: "/products/edit/:id", code: "products.edit", element: <AddProduct key="edit" />, showSidebar: false, node: [] },
          { name: "Ver producto", path: "/products/view/:id", code: "products.view", element: <AddProduct key="view" viewOnly />, showSidebar: false, node: [] },
          // Categorías, etiquetas, marcas y atributos en una sola opción con
          // pestañas; cada pestaña sigue exigiendo su propio permiso.
          { name: "Clasificaciones", path: "/products/classifications", code: "product_categories.list", codeIn: CLASSIFICATION_CODES, element: <ClassificationsPage />, showSidebar: true, node: [] },
          { name: "Costos", path: "/products/costs", code: "product_costs.list", element: <ProductCosts />, showSidebar: true, node: [] },
          // Rutas viejas: siguen existiendo para no romper enlaces guardados y
          // llevan a su pestaña dentro de Clasificaciones.
          { name: "Categorías", path: "/products/categories", code: "product_categories.list", element: <Navigate to={classificationPath("categorias")} replace />, showSidebar: false, node: [] },
          { name: "Etiquetas", path: "/products/tags", code: "product_tags.list", element: <Navigate to={classificationPath("etiquetas")} replace />, showSidebar: false, node: [] },
          { name: "Marcas", path: "/products/brands", code: "product_brands.list", element: <Navigate to={classificationPath("marcas")} replace />, showSidebar: false, node: [] },
          { name: "Atributos", path: "/products/attributes", code: "product_attributes.list", element: <Navigate to={classificationPath("atributos")} replace />, showSidebar: false, node: [] },
        ]
      },

      {
        code: "inventory.group", name: "Inventario", node: [
          { name: "Lista de inventario", path: "/inventory", code: "inventory.list", element: <Inventory />, showSidebar: true, node: [] },
          { name: "Movimientos de inventario", path: "/inventory/movements", code: "inventory_movements.list", element: <InventoryMovements />, showSidebar: true, node: [] },
          // Fuera del menú: se entra desde el botón de Movimientos de productos.
          { name: "Crear movimiento", path: "/inventory/movements/create", code: "inventory_movements.create", element: <CreateMovement />, showSidebar: false, node: [] },
          { name: "Código de barras", path: "/bar-codes", code: "barcodes.list", element: <BarcodesPage />, showSidebar: true, node: [] },
          { name: "Solicitudes de movimiento", path: "/inventory/movement-requests", code: "inventory_movement_requests.list", element: <MovementRequests />, showSidebar: true, node: [] },
          { name: "Crear solicitud", path: "/inventory/movement-requests/create", code: "inventory_movement_requests.create", element: <CreateMovementRequest />, showSidebar: false, node: [] },
          { name: "Editar solicitud", path: "/inventory/movement-requests/edit/:id", code: "inventory_movement_requests.edit", element: <EditMovementRequest />, showSidebar: false, node: [] },
          { name: "Enviar solicitud", path: "/inventory/movement-requests/send", code: "inventory_movement_requests.send", element: <CreateSendMovement />, showSidebar: false, node: [] },
        ]
      },

    ],
  },
  {
    name: "Clientes",
    icon: Contact,
    code: "customers",
    node: [
      {
        code: "customers.group", name: "Clientes", node: [
          { name: "Lista de clientes", path: "/customers/list", code: "customers.list", element: <AccountsList />, showSidebar: true, node: [] },
          { name: "Puntajes de clientes", path: "/customers/points", code: "customer_points.list", element: <CustomerPoints />, showSidebar: true, node: [] },
          { name: "Movimientos de puntos", path: "/customers/points/movements", code: "customer_points_movements.list", element: <CustomerPointsMovements />, showSidebar: true, node: [] },
          { name: "Niveles", path: "/customers/levels", code: "customer_levels.list", element: <CustomerLevels />, showSidebar: true, node: [] },
        ]
      },

    ],
  },
  {
    name: "Ventas",
    icon: ShoppingCart,
    code: "sales",
    node: [
      {
        code: "sales.group", name: "Ventas", node: [
          { name: "Lista de ventas", path: "/sales", code: "sales.list", element: <Sales />, showSidebar: true, node: [] },
          { name: "Ventas de franquiciados", path: "/sales/products/franchise", code: "sales_franchise.list", element: <FranchiseProducts />, showSidebar: true, node: [] },
          { name: "Pendientes de aceptar", path: "/sales/products/franchise/pending", code: "franchise_pending_reception.list", element: <FranchisePendingReception />, showSidebar: true, node: [] },
          { name: "Stock de franquicias", path: "/stock/products/franchise", code: "franchise_stock.list", element: <FranchiseStock />, showSidebar: false, node: [] },
          { name: "Conciliación de retornos", path: "/sales/products/franchise/reconciliation", code: "franchise_reconciliation.list", element: <FranchiseReconciliation />, showSidebar: true, node: [] },
          { name: "Reglas de precios de franquicias", path: "/sales/products/franchise/price-rules", code: "franchise_price_rules.list", element: <FranchisePriceRules />, showSidebar: false, node: [] },
          { name: "Añadir venta", path: "/sales/create", code: "sales.create", element: <CreateSale />, showSidebar: true, node: [] },
          { name: "Editar venta", path: "/sales/edit/:id", code: "sales.edit", element: <CreateSale />, showSidebar: false, node: [] },
          { name: "Sesiones de caja", path: "/pos", code: "pos.list", element: <POSList />, showSidebar: true, node: [] },
          { name: "Punto de venta", path: "/pos/open", code: "pos.open", element: <SalesPOS />, showSidebar: false, node: [] },
          { name: "Canales de venta", path: "/settings/order-channel-types", code: "sales_channels.list", element: <Navigate to="/settings/commercial?tab=canales" replace />, showSidebar: false, node: [] },
          { name: "Crear canal de venta", path: "/settings/order-channel-types/create", code: "sales_channels.create", element: <CreateOrderChannelType />, showSidebar: false, node: [] },
          { name: "Editar canal de venta", path: "/settings/order-channel-types/edit/:id", code: "sales_channels.edit", element: <CreateOrderChannelType />, showSidebar: false, node: [] },
        ]
      },

  {
    code: "changes_returns.group", name: "Cambios/Retornos", node: [
      { name: "Lista cambios/retornos", path: "/returns", code: "returns.list", element: <Returns />, showSidebar: true, node: [] },
      { name: "Añadir cambio/retorno", path: "/returns/add", code: "returns.create", element: <CreateReturn />, showSidebar: true, node: [] },
      { name: "Añadir cambio/retorno", path: "/returns/edit/:id", code: "returns.edit", element: <EditReturn />, showSidebar: false, node: [] },
    ]
  },

  {
    code: "discounts.group", name: "Descuentos", node: [
      { name: "Reglas de precios", path: "/discounts/price-rules", code: "price_rules.list", element: <PriceRulesPage />, showSidebar: true, node: [] },
      { name: "Crear regla de precio", path: "/discounts/price-rules/create", code: "price_rules.create", element: <PriceRuleFormPage />, showSidebar: false, node: [] },
      { name: "Editar regla de precio", path: "/discounts/price-rules/edit/:id", code: "price_rules.edit", element: <PriceRuleFormPage />, showSidebar: false, node: [] },
      { name: "Cumpleaños clientes", path: "/discounts/birthday-notification", code: "birthday_notifications.list", element: <BirthdayNotification />, showSidebar: true, node: [] },
    ]
  },

],
  },
  {
    // El modulo no es sobre proveedores: dentro viven el desarrollo de
    // producto, las ordenes y los procesos, y tambien las cotizaciones, que son
    // el documento del que salen los servicios de una orden.
    //
    // Los grupos separan lo que se MIRA a diario de lo que se CONFIGURA una
    // vez. El orden del menu es el del TRABAJO, no el alfabetico: primero se
    // desarrolla el producto, con eso se lanza la orden, de la orden salen las
    // cotizaciones y el plan maestro es la vista de todo lo que esta en marcha.
    name: "Producción",
    icon: Factory,
    code: "suppliers",
    node: [
      {
        code: "production.group", name: "Fabricación", node: [
          // Abre el grupo porque es donde empieza todo: sin receta no hay orden
          // que lanzar.
          { name: "Recetas", path: "/suppliers/explosions", code: "explosions.list", element: <ExplosionsList />, showSidebar: true, node: [] },
          // ":id" acepta también "new" para el alta, por eso cubre crear y editar.
          { name: "Detalle de desarrollo", path: "/suppliers/explosions/:id", code: "explosions.edit", element: <ExplosionDetail />, showSidebar: false, node: [] },
          { name: "Órdenes de producción", path: "/suppliers/production-orders", code: "production_orders.list", element: <ProductionOrdersList />, showSidebar: true, node: [] },
          { name: "Detalle de orden de producción", path: "/suppliers/production-orders/:id", code: "production_orders.edit", element: <ProductionOrderDetail />, showSidebar: false, node: [] },
          { name: "Lista de cotizaciones", path: "/quotations", code: "quotations.list", element: <Quotations />, showSidebar: true, node: [] },
          { name: "Nueva cotización", path: "/quotations/new", code: "quotations.create", element: <NewQuotation />, showSidebar: false, node: [] },
          { name: "Ver cotización", path: "/quotations/view/:id", code: "quotations.view", element: <QuotationDetail viewOnly />, showSidebar: false, node: [] },
          { name: "Editar cotización", path: "/quotations/edit/:id", code: "quotations.edit", element: <QuotationDetail />, showSidebar: false, node: [] },
          // Solo lectura, como en multicliente (pase 2026-11-11): lo que se
          // registra va en la OP. Reemplaza al «Plan maestro»; su ruta lleva aqui.
          { name: "Plan de producción", path: "/suppliers/master-plan", code: "production_plan.list", element: <MasterPlan />, showSidebar: true, node: [] },
          { name: "Plan maestro", path: "/suppliers/production-plan", code: "production_plan.list", element: <Navigate to="/suppliers/master-plan" replace />, showSidebar: false, node: [] },
          // Lo que se le debe a cada taller por trabajo ya recibido. Va aqui y
          // no en Movimientos porque la pregunta se hace desde produccion: se
          // paga por servicio, y el servicio vive en una cotizacion.
          { name: "Pagos y cobros", path: "/suppliers/payments-collections", code: "payments_collections.view", element: <PaymentsAndCollections />, showSidebar: true, node: [] },
          // La pantalla de antes lleva a su pestaña: enlaces y marcadores siguen sirviendo.
          { name: "Pagos a proveedores", path: "/suppliers/payments", code: "supplier_payments.list", element: <Navigate to="/suppliers/payments-collections?tab=suppliers" replace />, showSidebar: false, node: [] },
        ]
      },
      // De que se hace. La receta se fue a Fabricacion --nace ahi el flujo-- y
      // este grupo se queda con el material: su catalogo, donde esta y por que
      // se movio.
      {
        code: "development.group", name: "Desarrollo", node: [
          { name: "Almacén materiales", path: "/suppliers/materials", code: "supplier_materials.list", element: <MaterialsList />, showSidebar: true, node: [] },
          { name: "Ficha de material", path: "/suppliers/materials/:id", code: "supplier_materials.edit", element: <MaterialDetail />, showSidebar: false, node: [] },
          // Donde ESTA el material, que no es lo mismo que cuanto hay: la lista
          // de Materiales suma todos los almacenes.
          { name: "Lista de inventario", path: "/suppliers/material-inventory", code: "material_inventory.list", element: <MaterialInventory />, showSidebar: true, node: [] },
          { name: "Movimientos de materiales", path: "/suppliers/material-movements", code: "material_movements.list", element: <MaterialMovements />, showSidebar: true, node: [] },
          { name: "Enviar material a servicio", path: "/suppliers/material-movements/create", code: "material_movements.create", element: <MaterialDispatchCreate />, showSidebar: false, node: [] },
        ]
      },
      // Se configura una vez y no se vuelve a tocar.
      //
      // FALTA "Almacén proveedores" (supplier_warehouses.*), que en el origen
      // es la misma pantalla de Configuracion > Almacenes con el proveedor
      // obligatorio. Aqui esa pantalla lee por edge function y no por tabla,
      // asi que darle el filtro por proveedor exige tocar el flujo de almacenes
      // de personalizado --frontend Y su edge function--, que no es parte de
      // este modulo. Sus permisos ya estan sembrados y quedan inertes hasta que
      // exista la ruta.
      {
        code: "catalogs.group", name: "Catálogos", node: [
          // Los nombres son los de multicliente: process_group = proceso
          // (Corte, Confeccion), processes = operacion. Las rutas y los codigos
          // siguen nombrando la tabla, por eso "Procesos" apunta a /process-groups.
          { name: "Procesos", path: "/suppliers/process-groups", code: "process_groups.list", element: <ProcessGroupsList />, showSidebar: true, node: [] },
          { name: "Operaciones", path: "/suppliers/processes", code: "processes.list", element: <ProcessesList />, showSidebar: true, node: [] },
          { name: "Clases de materiales", path: "/suppliers/material-classes", code: "material_classes.list", element: <MaterialClassesList />, showSidebar: true, node: [] },
          { name: "Atributos de materiales", path: "/suppliers/material-attributes", code: "material_attributes.list", element: <MaterialAttributesList />, showSidebar: true, node: [] },
          { name: "Lista de proveedores", path: "/suppliers", code: "suppliers.list", element: <SuppliersList />, showSidebar: true, node: [] },
        ]
      },
    ],
  },
  {
    // Asistencia traida de multicliente (2026-11-25): marcas, pagos y bolsa de
    // horas, horarios, feriados, puntos y equipos de marcacion (kiosco y reloj
    // de huella). El cuadre de horas esta en Reportes; el kiosco publico
    // (/asistencia) va fuera, en el router; marcar mi asistencia, en el header.
    name: "Asistencia",
    icon: Clock,
    code: "attendance",
    node: [
      {
        code: "attendance.group", name: "Asistencia", node: [
          {
            name: "Marcas", path: "/attendance", code: "attendance.list", element: <AttendancePage />, showSidebar: true,
            node: [
              { code: "attendance.manage", name: "Registrar y corregir marcas" },
            ],
          },
          { name: "Cuadre de horas", path: "/attendance/timesheet", code: "attendance_timesheet.list", element: <Navigate to="/reports/timesheet" replace />, showSidebar: false, node: [] },
          // Pagos por trabajador y bolsa de horas (horas extra y feriados con descanso).
          { name: "Pagos", path: "/attendance/payments", code: "attendance_payments.list", element: <PaymentsPage />, showSidebar: true, node: [] },
          { name: "Marcar mi asistencia", path: "/attendance/me", code: "attendance.mark_self", element: <Navigate to="/" replace />, showSidebar: false, node: [] },
          { name: "Horarios", path: "/attendance/schedules", code: "attendance_schedules.list", element: <SchedulesPage />, showSidebar: true, node: [] },
          { name: "Feriados", path: "/attendance/holidays", code: "attendance_holidays.list", element: <HolidaysPage />, showSidebar: true, node: [] },
          { name: "Puntos de marcación", path: "/attendance/points", code: "attendance_points.list", element: <PointsPage />, showSidebar: true, node: [] },
          { name: "Equipos de marcación", path: "/attendance/devices", code: "attendance_devices.list", element: <DevicesPage />, showSidebar: true, node: [] },
          // attendance.config: la seccion «Asistencia y pago» de Usuarios.
          { name: "Asistencia y pago", path: "/attendance/settings", code: "attendance.config", element: <Navigate to="/attendance/schedules" replace />, showSidebar: false, node: [] },
        ]
      },
    ],
  },
{
  name: "Movimientos",
    icon: Banknote,
      code: "movements",
        node: [
          {
            code: "movements.group", name: "Movimientos", node: [
              { name: "Lista de movimientos", path: "/movements", code: "movements.list", element: <MovementsPage />, showSidebar: true, node: [] },
              { name: "Añadir gasto", path: "/movements/add/expenses", code: "movements_expenses.create", element: <AddMovementPage movementType="expense" />, showSidebar: true, node: [] },
              { name: "Añadir ingreso", path: "/movements/add/income", code: "movements_income.create", element: <AddMovementPage movementType="income" />, showSidebar: true, node: [] },
            ]
          },
        ],
  },
{
  name: "Facturación",
    icon: FileText,
      code: "invoices",
        node: [
          {
            code: "invoices.group", name: "Facturación", node: [
              { name: "Lista de comprobantes", path: "/invoices", code: "invoices.list", element: <Invoices />, showSidebar: true, node: [] },
              { name: "Crear comprobante", path: "/invoices/add", code: "invoices.create", element: <CreateInvoice />, showSidebar: true, node: [] },
              { name: "Editar comprobante", path: "/invoices/edit/:invoiceId", code: "invoices.edit", element: <CreateInvoice />, showSidebar: false, node: [] },
              { name: "Ver comprobante", path: "/invoices/view/:invoiceId", code: "invoices.view", element: <CreateInvoice viewOnly />, showSidebar: false, node: [] },
              { name: "Series", path: "/invoices/series", code: "invoice_series.list", element: <InvoiceSeriesPage />, showSidebar: true, node: [] },
              { name: "Crear serie", path: "/invoices/series/add", code: "invoice_series.create", element: <InvoiceSeriesFormPage />, showSidebar: false, node: [] },
              { name: "Editar serie", path: "/invoices/series/edit/:serieId", code: "invoice_series.edit", element: <InvoiceSeriesFormPage />, showSidebar: false, node: [] },
            ]
          },
        ],
  },
{
  name: "Reportes",
    icon: Calendar,
      code: "reports",
        node: [
          {
            code: "reports.group", name: "Reportes", node: [
              { name: "Ventas", path: "/reports/sales", code: "reports_sales.view", element: <ReportsSalesPage />, showSidebar: true, node: [] },
              { name: "Productos", path: "/reports/products", code: "reports_products.view", element: <ReportsProductsPage />, showSidebar: true, node: [] },
              { name: "Inventario", path: "/reports/stock", code: "reports_stock.view", element: <ReportsStockPage />, showSidebar: true, node: [] },
              { name: "Cambios/Retornos", path: "/reports/returns", code: "reports_returns.view", element: <ReportsReturnsPage />, showSidebar: true, node: [] },
              { name: "Financiero", path: "/reports/movements", code: "reports_movements.view", element: <ReportsMovementsPage />, showSidebar: true, node: [] },
              { name: "Clientes", path: "/reports/clients", code: "reports_clients.view", element:  <ReportsClientsPage />, showSidebar: true, node: [] },
              { name: "Regla de precios", path: "/reports/price-rules", code: "reports_price_rules.view", element: <PriceRulesReportPage />, showSidebar: true, node: [] },
              { name: "Vendedores", path: "/reports/sellers", code: "reports_sellers.view", element: <ReportsSellersPage />, showSidebar: true, node: [] },
              // Cuadre de horas de Asistencia.
              { name: "Cuadre de horas", path: "/reports/timesheet", code: "attendance_timesheet.list", element: <TimesheetPage />, showSidebar: true, node: [] },
            ]
          },
        ],
  },
{
  name: "Configuración",
    icon: Settings,
      code: "settings",
        node: [
          {
            code: "settings.group", name: "Configuración", node: [
              // Negocio incluye Almacenes, Sucursales y (en Documentos) Plantillas de impresión.
              { name: "Negocio", path: "/settings/business", code: "business_parameters.list", codeIn: BUSINESS_EXTRA_CODES, element: <BusinessPage />, showSidebar: true, node: [] },
              // Precios, envíos, métodos de pago, cuentas de negocio y canales de venta en pestañas.
              { name: "Comercial", path: "/settings/commercial", code: "price_lists.list", codeIn: COMMERCIAL_CODES, element: <CommercialPage />, showSidebar: true, node: [] },
              // Diseño de los PDF del ERP. print_templates.edit entra con el editor
              // (/settings/print-templates/edit/:id); se asigna desde Roles.
              { name: "Plantillas de impresión", path: "/settings/print-templates", code: "print_templates.list", element: <Navigate to="/settings/business?tab=documents" replace />, showSidebar: false, node: [] },
              { name: "Tipos de inventario", path: "/settings/stock-types", code: "stock_types.list", element: <Navigate to="/settings/business?tab=operations" replace />, showSidebar: false, node: [] },
              { name: "Precios", path: "/settings/price-list", code: "price_lists.list", element: <Navigate to="/settings/commercial?tab=precios" replace />, showSidebar: false, node: [] },
              { name: "Envíos", path: "/shipping", code: "shipments.list", element: <Navigate to="/settings/commercial?tab=envios" replace />, showSidebar: false, node: [] },
              { name: "Crear envío", path: "/shipping/create", code: "shipments.create", element: <CreateShipping />, showSidebar: false, node: [] },
              { name: "Editar envío", path: "/shipping/edit/:id", code: "shipments.edit", element: <CreateShipping />, showSidebar: false, node: [] },
              { name: "Métodos de pago", path: "/settings/payment-methods", code: "payment_methods.list", element: <Navigate to="/settings/commercial?tab=metodos-pago" replace />, showSidebar: false, node: [] },
              { name: "Cuentas de negocio", path: "/settings/business-accounts", code: "business_accounts.list", element: <Navigate to="/settings/commercial?tab=cuentas" replace />, showSidebar: false, node: [] },
              { name: "Almacenes", path: "/settings/warehouses", code: "warehouses.list", element: <Navigate to="/settings/business?tab=almacenes" replace />, showSidebar: false, node: [] },
              { name: "Crear almacén", path: "/settings/warehouses/create", code: "warehouses.create", element: <CreateWarehouses />, showSidebar: false, node: [] },
              { name: "Editar almacén", path: "/settings/warehouses/edit/:id", code: "warehouses.edit", element: <CreateWarehouses />, showSidebar: false, node: [] },
              { name: "Sucursales", path: "/settings/branches", code: "branches.list", element: <Navigate to="/settings/business?tab=sucursales" replace />, showSidebar: false, node: [] },
              { name: "Crear sucursal", path: "/settings/branches/create", code: "branches.create", element: <CreateBranch />, showSidebar: false, node: [] },
              { name: "Editar sucursal", path: "/settings/branches/edit/:id", code: "branches.edit", element: <CreateBranch />, showSidebar: false, node: [] },
              { name: "Auditoría", path: "/settings/audit", code: "audit_log.list", element: <AuditLogPage />, showSidebar: true, node: [] },
            ]
          },
          {
            code: "users.group", name: "Usuarios", node: [
              // Crear usuario y Crear rol no van en el menú: se abren desde cada lista.
              { name: "Lista de usuarios", path: "/settings/users", code: "users.list", element: <UsersList />, showSidebar: true, node: [] },
              { name: "Lista de roles", path: "/settings/roles", code: "roles.list", element: <RolesList />, showSidebar: true, node: [] },
              { name: "Crear usuario", path: "/settings/users/create", code: "users.create", element: <CreateUser />, showSidebar: false, node: [] },
              { name: "Editar usuario", path: "/settings/users/edit/:uid", code: "users.edit", element: <CreateUser />, showSidebar: false, node: [] },
            ]
          },
          {
            code: "roles.group", name: "Roles", node: [
              { name: "Crear rol", path: "/settings/roles/create", code: "roles.create", element: <CreateRole />, showSidebar: false, node: [] },
              { name: "Editar rol", path: "/settings/roles/edit/:id", code: "roles.edit", element: <CreateRole />, showSidebar: false, node: [] },
            ]
          },

        ],
  },
{
  name: "Ecommerce",
    icon: LayoutGrid,
      code: "ecommerce",
        node: [
          {
            code: "ecommerce.group", name: "Ecommerce", node: [
              // Listado del editor visual. El editor de cada página va a pantalla
              // completa, fuera del DashboardLayout: está en app/routes/index.tsx.
              { name: "Editor de sitio", path: "/ecommerce/editor", code: "ecommerce_editor.list", codeIn: ["ecommerce_media.list"], element: <SiteEditorTabsPage />, showSidebar: true, node: [] },
              // Ahora es una pestaña de Editor de sitio.
              { name: "Galería de medios", path: "/ecommerce/medios", code: "ecommerce_media.list", element: <Navigate to="/ecommerce/editor?tab=medios" replace />, showSidebar: false, node: [] },
              { name: "Edición masiva", path: "/ecommerce/edit", code: "ecommerce_bulk_edit.view", element: <MassiveEditPage />, showSidebar: true, node: [] },
              { name: "Reclamaciones", path: "/ecommerce/reclamaciones", code: "ecommerce_claims.list", element: <ReclamacionesPage />, showSidebar: true, node: [] },
              { name: "Ver reclamación", path: "/ecommerce/reclamaciones/view/:id", code: "ecommerce_claims.view", element: <ReclamacionViewPage />, showSidebar: false, node: [] },
            ]
          },

        ],
  },
{
  name: "CRM",
    icon: MessagesSquare,
      code: "crm",
        node: [
          {
            code: "crm.group", name: "Chats", node: [
              // La bandeja lee chat_conversations del canal CHBOTW: hoy el ERP
              // comparte numero con el chatbot, asi que los mensajes que el bot
              // ya registra son los mismos que ve el equipo.
              // Chats y Chats Status van en su propio lienzo (canvas), como el
              // editor visual del ecommerce: pantalla completa y pestaña nueva.
              { name: "Chats", path: "/crm/conversations", code: "crm_conversations.list", element: <CrmInboxPage />, showSidebar: true, canvas: true, node: [] },
              { name: "Chats Status", path: "/crm/board", code: "crm_board.list", element: <CrmBoardPage />, showSidebar: true, canvas: true, node: [] },
              // Mide ventas por sale_type, no conversaciones: es el unico del
              // CRM que funciona en produccion sin depender del chat.
              { name: "Rendimiento por canal", path: "/crm/channels", code: "crm_channels.list", element: <CrmChannelsPage />, showSidebar: true, node: [] },
              // Los costos son egresos normales en movements: esta pantalla los
              // lee y cruza, y el alta manda al formulario de gastos que ya existe.
              { name: "Costos por canal", path: "/crm/costs", code: "crm_costs.list", element: <CrmCostsPage />, showSidebar: true, node: [] },
              // WhatsApp, Instagram, Facebook y TikTok del negocio: bot por red,
              // canal de venta y conexión con Meta. Usa el permiso de Chats; la
              // edición la habilita crm_messaging.manage dentro de la pantalla.
              { name: "Canales de mensajería", path: "/crm/messaging", code: "crm_conversations.list", element: <CrmMessagingChannelsPage />, showSidebar: true, node: [] },
            ]
          },
          {
            code: "crm_chatbot.group", name: "Chatbot", node: [
              // T-902: los textos fijos que manda el bot. La pantalla y los SP
              // exigen ademas rol admin (no basta con tener el permiso).
              { name: "Plantillas", path: "/crm/chatbot/templates", code: "crm_chatbot_templates.list", element: <CrmChatbotTemplatesPage />, showSidebar: true, node: [] },
              // El prompt del bot en párrafos que edita la tienda (chatbot_prompt_blocks) y sus ajustes. Solo admin, como Plantillas.
              { name: "Consideraciones", path: "/crm/chatbot/considerations", code: "crm_chatbot_behavior.list", element: <CrmChatbotConsiderationsPage />, showSidebar: true, node: [] },
            ]
          },

        ],
},
] as const satisfies ModulePermission[];

//#region TYPED FOR CAPABILITIES
export type LeafPermissionCode =
  (typeof APP_PERMISSIONS_CONFIG)[number]["node"][number]["node"][number]["node"][number]["code"];
//#endregion

//#region DATA ADAPTERS
/** Codes que abren una ruta: el suyo más los de `codeIn`, si los tiene. */
function routeCodes(route: Pick<RoutePermission, "code" | "codeIn">): string[] {
  return [route.code, ...(route.codeIn ?? [])];
}

/** El plan que pide una ruta que el usuario no tiene: el del primer code bloqueado. */
export function getLockedPlan(
  codes: readonly string[],
  granted: readonly string[],
  locked: Record<string, TenantSubscription>,
): TenantSubscription | null {
  if (codes.some((c) => granted.includes(c))) return null;
  const lockedCode = codes.find((c) => c in locked);
  return lockedCode ? locked[lockedCode] : null;
}

/** ¿Hay alguna opción del menú que el plan no incluya? */
export function hasLockedRoutes(
  modules: readonly ModulePermission[],
  granted: readonly string[],
  locked: Record<string, TenantSubscription>,
): boolean {
  return modules.some((module) =>
    module.node.some((subModule) =>
      subModule.node.some(
        (route) => route.showSidebar && getLockedPlan(routeCodes(route), granted, locked) !== null
      )
    )
  );
}

export function getRoutes(
  modules: ModulePermission[]
): (Pick<RoutePermission, "code" | "codeIn" | "path" | "element"> & { canvas: boolean })[] {
  return modules.flatMap((module) =>
    module.node.flatMap((subModule) =>
      subModule.node.map(({ code, codeIn, path, element, canvas }) => ({
        code,
        codeIn,
        path,
        element,
        canvas: canvas === true,
      }))
    )
  );
}

/** Rutas con lienzo propio, en el orden de la config: las pestañas del lienzo. */
export function getCanvasRoutes(modules: ModulePermission[]): Pick<RoutePermission, "code" | "name" | "path">[] {
  return modules.flatMap((module) =>
    module.node.flatMap((subModule) =>
      subModule.node
        .filter((route) => route.canvas === true)
        .map(({ code, name, path }) => ({ code, name, path }))
    )
  );
}

export function getSidebar(modules: ModulePermission[]) {
  return modules.map(({ code, name, icon, node }) => ({
    code,
    name,
    icon,
    node: node.flatMap((subModule) => [
      { code: subModule.code, name: subModule.name },
      ...subModule.node
        .filter((route) => route.showSidebar)
        .map(({ code, name, path, canvas }) => ({ code, name, path, canvas: canvas === true })),
    ]),
  }));
}

// `locked` (code → plan mínimo) llega solo para un admin. Una ruta bloqueada se
// muestra con `lockedPlan`; si TODAS las rutas visibles de un módulo lo están,
// el módulo se pinta como una sola fila bloqueada (`lockedPlan` con el plan más
// bajo de sus rutas y `node` vacío) para no llenar el menú de candados.
export function getFilterSidebar(
  modules: ModulePermission[],
  codes: string[],
  locked: Record<string, TenantSubscription> = {},
) {
  return modules
    .map(({ code, name, icon, node }) => {
      const subModules = node.flatMap((subModule) => {
        const routes = subModule.node
          .filter((route) => route.showSidebar)
          .filter((route) => routeCodes(route).some((c) => codes.includes(c) || c in locked))
          .map((route) => ({
            code: route.code,
            name: route.name,
            path: route.path,
            canvas: route.canvas === true,
            lockedPlan: getLockedPlan(routeCodes(route), codes, locked),
          }));

        return routes.length > 0
          ? [{ code: subModule.code, name: subModule.name }, ...routes]
          : [];
      });

      const lockedRoutes = subModules.flatMap((item) =>
        "path" in item && item.lockedPlan ? [item.lockedPlan] : []
      );
      const allLocked =
        lockedRoutes.length > 0 &&
        subModules.every((item) => !("path" in item) || item.lockedPlan);
      const lockedPlan = allLocked
        ? lockedRoutes.reduce((min, plan) =>
            (plan.number ?? Infinity) < (min.number ?? Infinity) ? plan : min
          )
        : null;

      return { code, name, icon, lockedPlan, node: lockedPlan ? [] : subModules };
    })
    .filter((module) => module.lockedPlan || module.node.length > 0);
}

export function getPermissions(modules: ModulePermission[]): WithNode<Pick<RoutePermission, "code" | "name">>[] {
  return modules
    .map(({ code, name, node }) => ({
      code,
      name,
      node: node.flatMap((subModule) =>
        subModule.node.map(({ code, name }) => ({ code, name }))
      ),
    }))
    .filter((module) => module.node.length > 0);
}

export function getComponents(modules: ModulePermission[]): WithNode<ComponentPermission>[] {
  return modules
    .map((module) => ({
      code: module.code,
      name: module.name,
      node: module.node.flatMap((subModule) =>
        subModule.node.flatMap((route) => route.node)
      ),
    }))
    .filter((module) => module.node.length > 0);
}
//#endregion
