/**
 * Dónde se muestra cada permiso en Configuración › Roles.
 *
 * Es SOLO presentación. El permiso sigue siendo suelto: se concede y se revisa
 * por su `code`, y el rol guarda la lista de permisos marcados, nunca un módulo.
 * Mover un code de módulo aquí no le da ni le quita acceso a nadie.
 *
 * Al crear un permiso nuevo en la base, agregarlo aquí en su pantalla. Si se
 * olvida no se pierde: sale en el módulo «Otros» con el nombre de la base.
 *
 * - Los módulos siguen el orden y los nombres del menú (app/data/permissions).
 * - La PRIMERA acción de una pantalla es la que deja entrar: las demás la
 *   necesitan (marcar una la marca; quitarla quita las demás).
 * - Si un solo permiso abre la pantalla y además deja cambiar cosas, el texto lo
 *   dice («Ver y editar»).
 */
export interface PermissionActionDef {
  code: string;
  label: string;
}

export interface PermissionScreenDef {
  name: string;
  /** Qué se hace ahí, en palabras del usuario. */
  description: string;
  actions: readonly PermissionActionDef[];
}

export interface PermissionModuleDef {
  name: string;
  screens: readonly PermissionScreenDef[];
}

const ver = (code: string, label = "Ver"): PermissionActionDef => ({ code, label });
const accion = (code: string, label: string): PermissionActionDef => ({ code, label });

export const OTHER_MODULE = "Otros";

export const PERMISSION_MODULES: readonly PermissionModuleDef[] = [
  {
    name: "Productos",
    screens: [
      {
        name: "Lista de productos",
        description: "El catálogo de la tienda.",
        actions: [
          ver("products.list", "Ver lista"),
          ver("products.view", "Ver ficha"),
          accion("products.create", "Crear"),
          accion("products.edit", "Editar"),
          accion("products.delete", "Eliminar"),
        ],
      },
      {
        name: "Costos",
        description: "Cuánto cuesta cada producto.",
        actions: [
          ver("product_costs.list"),
          accion("product_costs.edit", "Editar"),
        ],
      },
      {
        name: "Categorías",
        description: "Clasificaciones de productos.",
        actions: [
          ver("product_categories.list"),
          accion("product_categories.create", "Crear"),
          accion("product_categories.edit", "Editar"),
          accion("product_categories.delete", "Eliminar"),
        ],
      },
      {
        name: "Etiquetas",
        description: "Clasificaciones de productos.",
        actions: [
          ver("product_tags.list"),
          accion("product_tags.create", "Crear"),
          accion("product_tags.edit", "Editar"),
          accion("product_tags.delete", "Eliminar"),
        ],
      },
      {
        name: "Marcas de productos",
        description: "Clasificaciones de productos.",
        actions: [
          ver("product_brands.list"),
          accion("product_brands.create", "Crear"),
          accion("product_brands.edit", "Editar"),
          accion("product_brands.delete", "Eliminar"),
        ],
      },
      {
        name: "Atributos",
        description: "Talla, color y otras variaciones.",
        actions: [
          ver("product_attributes.list"),
          accion("product_attributes.create", "Crear"),
          accion("product_attributes.edit", "Editar"),
          accion("product_attributes.delete", "Eliminar"),
        ],
      },
      {
        name: "Términos de atributos",
        description: "Los valores de cada atributo: S, M, rojo, azul. Se ven dentro de Atributos.",
        actions: [
          ver("product_terms.list"),
          accion("product_terms.create", "Crear"),
          accion("product_terms.edit", "Editar"),
          accion("product_terms.delete", "Eliminar"),
        ],
      },
    ],
  },
  {
    name: "Inventario",
    screens: [
      {
        name: "Lista de inventario",
        description: "Stock por almacén.",
        actions: [
          ver("inventory.list"),
          accion("inventory.edit", "Editar stock"),
        ],
      },
      {
        name: "Movimientos de productos",
        description: "Entradas, salidas y traslados.",
        actions: [
          ver("inventory_movements.list", "Ver lista"),
          ver("inventory_movements.view", "Ver detalle"),
          accion("inventory_movements.create", "Crear"),
        ],
      },
      {
        name: "Solicitudes de movimiento",
        description: "Pedidos de mercadería entre almacenes.",
        actions: [
          ver("inventory_movement_requests.list"),
          accion("inventory_movement_requests.create", "Crear"),
          accion("inventory_movement_requests.edit", "Editar"),
          accion("inventory_movement_requests.send", "Enviar"),
        ],
      },
      {
        name: "Código de barras",
        description: "Crear e imprimir etiquetas.",
        actions: [
          ver("barcodes.list"),
          accion("barcodes.create", "Crear"),
          accion("barcodes.print", "Reimprimir"),
        ],
      },
    ],
  },
  {
    name: "Clientes",
    screens: [
      {
        name: "Lista de clientes",
        description: "Datos y compras de cada cliente.",
        actions: [
          ver("customers.list"),
          accion("customers.account_access", "Dar acceso a su cuenta de la tienda"),
        ],
      },
      {
        name: "Niveles",
        description: "Beneficios según el nivel del cliente.",
        actions: [
          ver("customer_levels.list"),
          accion("customer_levels.create", "Crear"),
          accion("customer_levels.edit", "Editar"),
          accion("customer_levels.delete", "Eliminar"),
        ],
      },
      { name: "Puntajes", description: "Puntos de cada cliente.", actions: [ver("customer_points.list")] },
      {
        name: "Movimientos de puntos",
        description: "Historial de puntos.",
        actions: [
          ver("customer_points_movements.list"),
          accion("customer_points_movements.create", "Sumar puntos"),
        ],
      },
    ],
  },
  {
    name: "Ventas",
    screens: [
      {
        name: "Lista de ventas",
        description: "Pedidos y sus pagos.",
        actions: [
          ver("sales.list"),
          accion("sales.create", "Crear"),
          accion("sales.edit", "Editar"),
        ],
      },
      {
        name: "Caja",
        description: "Sesiones de caja y punto de venta.",
        actions: [
          ver("pos.list", "Ver sesiones"),
          ver("pos.view", "Ver detalle de una sesión"),
          accion("pos.open", "Vender en el punto de venta"),
        ],
      },
      {
        name: "Ventas de franquiciados",
        description: "Lo que vendieron los franquiciados y sus pagos.",
        actions: [
          ver("sales_franchise.list"),
          accion("sales_franchise.adjust_price", "Ajustar precio de venta"),
          accion("sales_franchise.create", "Crear franquiciado sin Neura"),
          accion("sales_franchise.pay", "Registrar pagos de franquiciados sin Neura"),
        ],
      },
      { name: "Pendientes de aceptar", description: "Mercadería enviada que el franquiciado aún no recibe.", actions: [ver("franchise_pending_reception.list")] },
      { name: "Stock de franquicias", description: "Mercadería que le queda a cada franquiciado. Se abre desde Ventas de franquiciados.", actions: [ver("franchise_stock.list")] },
      { name: "Conciliación de retornos", description: "Compara el saldo esperado con el stock de cada franquiciado.", actions: [ver("franchise_reconciliation.list")] },
      {
        name: "Cambios y retornos",
        description: "Cambios y devoluciones de un pedido.",
        actions: [
          ver("returns.list"),
          accion("returns.create", "Crear"),
          accion("returns.edit", "Editar"),
        ],
      },
      {
        name: "Reglas de precios",
        description: "Descuentos y promociones.",
        actions: [
          ver("price_rules.list"),
          accion("price_rules.create", "Crear"),
          accion("price_rules.edit", "Editar"),
          accion("price_rules.delete", "Eliminar"),
        ],
      },
      {
        name: "Cumpleaños de clientes",
        description: "Quién cumple años.",
        actions: [
          ver("birthday_notifications.list"),
          accion("birthday_notifications.send", "Enviar saludo por WhatsApp"),
        ],
      },
    ],
  },
  {
    name: "Producción",
    screens: [
      {
        name: "Recetas",
        description: "Materiales y operaciones de cada prenda.",
        actions: [
          ver("explosions.list", "Ver lista"),
          accion("explosions.edit", "Crear y editar"),
        ],
      },
      {
        name: "Órdenes de producción",
        description: "Prendas, materiales y avance de cada orden.",
        actions: [
          ver("production_orders.list", "Ver lista"),
          accion("production_orders.edit", "Crear y editar"),
        ],
      },
      {
        name: "Cotizaciones",
        description: "Servicios que se encargan a los proveedores.",
        actions: [
          ver("quotations.list", "Ver lista"),
          ver("quotations.view", "Ver detalle"),
          accion("quotations.create", "Crear"),
          accion("quotations.edit", "Editar"),
        ],
      },
      { name: "Plan de producción", description: "Qué se produce y para cuándo.", actions: [accion("production_plan.list", "Entrar")] },
      {
        name: "Pagos y cobros",
        description: "Lo que se debe a los talleres.",
        actions: [
          accion("payments_collections.view", "Entrar"),
          accion("supplier_payments.list", "Pagar a proveedores"),
        ],
      },
      {
        name: "Lista de materiales",
        description: "Telas, avíos y otros insumos.",
        actions: [
          accion("supplier_materials.list", "Ver y eliminar"),
          accion("supplier_materials.edit", "Crear y editar"),
        ],
      },
      { name: "Inventario de materiales", description: "Stock de telas y avíos.", actions: [accion("material_inventory.list", "Ver y editar")] },
      {
        name: "Movimientos de materiales",
        description: "Entradas y salidas de materiales.",
        actions: [
          ver("material_movements.list"),
          accion("material_movements.create", "Crear"),
        ],
      },
      { name: "Procesos", description: "Corte, costura, acabado y demás.", actions: [accion("process_groups.list", "Ver y editar")] },
      { name: "Operaciones", description: "Pasos de cada proceso y su tarifa.", actions: [accion("processes.list", "Ver y editar")] },
      { name: "Clases de materiales", description: "Cómo se agrupan los materiales.", actions: [accion("material_classes.list", "Ver y editar")] },
      { name: "Atributos de materiales", description: "Color, ancho y otras características.", actions: [accion("material_attributes.list", "Ver y editar")] },
      { name: "Proveedores", description: "Lista de proveedores.", actions: [accion("suppliers.list", "Ver y editar")] },
    ],
  },
  {
    name: "Asistencia",
    screens: [
      {
        name: "Marcas de asistencia",
        description: "Entradas y salidas del personal.",
        actions: [
          ver("attendance.list"),
          accion("attendance.manage", "Registrar y corregir"),
        ],
      },
      { name: "Marcar mi asistencia", description: "Botón para marcar la propia entrada y salida.", actions: [accion("attendance.mark_self", "Marcar")] },
      { name: "Cuadre de horas", description: "Horas trabajadas por persona.", actions: [ver("attendance_timesheet.list")] },
      { name: "Pagos de asistencia", description: "Horas por pagar y pagadas.", actions: [ver("attendance_payments.list")] },
      { name: "Asistencia y pago del trabajador", description: "Horario, tarifa y PIN en la ficha de cada persona.", actions: [accion("attendance.config", "Ver y editar")] },
      { name: "Horarios", description: "Turnos de trabajo.", actions: [accion("attendance_schedules.list", "Ver y editar")] },
      { name: "Feriados", description: "Días feriados y cómo se pagan.", actions: [accion("attendance_holidays.list", "Ver y editar")] },
      { name: "Puntos de marcación", description: "Lugares donde se puede marcar.", actions: [accion("attendance_points.list", "Ver y editar")] },
      { name: "Equipos de marcación", description: "Relojes de huella y tablets.", actions: [accion("attendance_devices.list", "Ver y editar")] },
    ],
  },
  {
    name: "Movimientos",
    screens: [
      {
        name: "Ingresos y gastos",
        description: "Movimientos de dinero del negocio.",
        actions: [
          ver("movements.list", "Ver lista"),
          ver("movements.view", "Ver detalle"),
          accion("movements_income.create", "Añadir ingreso"),
          accion("movements_expenses.create", "Añadir gasto"),
          accion("movements.accounts.all_branches", "Usar cajas de todas las sucursales"),
          accion("movements.reasons.all", "Usar todos los motivos"),
          accion("movements.reasons.create", "Crear motivos"),
        ],
      },
    ],
  },
  {
    name: "Facturación",
    screens: [
      {
        name: "Comprobantes",
        description: "Boletas, facturas y notas.",
        actions: [
          ver("invoices.list", "Ver lista"),
          ver("invoices.view", "Ver detalle"),
          accion("invoices.create", "Crear"),
          accion("invoices.edit", "Editar"),
          ver("invoices.print", "Ver PDF"),
          accion("invoices.download", "Descargar XML"),
        ],
      },
      {
        name: "Series",
        description: "Numeración de los comprobantes.",
        actions: [
          ver("invoice_series.list"),
          accion("invoice_series.create", "Crear"),
          accion("invoice_series.edit", "Editar"),
        ],
      },
    ],
  },
  {
    name: "Reportes",
    screens: [
      { name: "Reporte de ventas", description: "Cuánto se vendió.", actions: [ver("reports_sales.view")] },
      { name: "Reporte de productos", description: "Qué se vende más.", actions: [ver("reports_products.view")] },
      { name: "Reporte de inventario", description: "Valor y rotación del stock.", actions: [ver("reports_stock.view")] },
      { name: "Reporte de cambios y retornos", description: "Qué se devuelve.", actions: [ver("reports_returns.view")] },
      { name: "Reporte financiero", description: "Ingresos y gastos.", actions: [ver("reports_movements.view")] },
      { name: "Reporte de clientes", description: "Quién compra y cuánto.", actions: [ver("reports_clients.view")] },
      { name: "Reporte de reglas de precios", description: "Resultado de los descuentos.", actions: [ver("reports_price_rules.view")] },
      { name: "Reporte de vendedores", description: "Ventas por vendedor.", actions: [ver("reports_sellers.view")] },
    ],
  },
  {
    name: "Configuración",
    screens: [
      { name: "Negocio", description: "Datos de la empresa y reglas generales.", actions: [accion("business_parameters.list", "Ver y editar")] },
      {
        name: "Sucursales",
        description: "Locales del negocio.",
        actions: [
          ver("branches.list"),
          accion("branches.create", "Crear"),
          accion("branches.edit", "Editar"),
          accion("branches.delete", "Eliminar"),
        ],
      },
      {
        name: "Almacenes",
        description: "Dónde se guarda el stock.",
        actions: [
          ver("warehouses.list"),
          accion("warehouses.create", "Crear"),
          accion("warehouses.edit", "Editar"),
          accion("warehouses.delete", "Eliminar"),
        ],
      },
      {
        name: "Tipos de inventario",
        description: "Disponible, fallado y otros.",
        actions: [
          ver("stock_types.list"),
          accion("stock_types.create", "Crear"),
          accion("stock_types.edit", "Editar"),
        ],
      },
      {
        name: "Plantillas de impresión",
        description: "Formato de tickets, etiquetas y documentos.",
        actions: [
          ver("print_templates.list"),
          accion("print_templates.edit", "Editar"),
        ],
      },
      {
        name: "Listas de precios",
        description: "Precio normal, mayorista y otros.",
        actions: [
          ver("price_lists.list"),
          accion("price_lists.create", "Crear"),
          accion("price_lists.edit", "Editar"),
          accion("price_lists.delete", "Eliminar"),
        ],
      },
      {
        name: "Envíos",
        description: "Métodos y costos de envío.",
        actions: [
          ver("shipments.list"),
          accion("shipments.create", "Crear"),
          accion("shipments.edit", "Editar"),
          accion("shipments.delete", "Eliminar"),
        ],
      },
      {
        name: "Métodos de pago",
        description: "Efectivo, tarjeta, Yape y otros.",
        actions: [
          ver("payment_methods.list"),
          accion("payment_methods.create", "Crear"),
          accion("payment_methods.edit", "Editar"),
          accion("payment_methods.delete", "Eliminar"),
        ],
      },
      {
        name: "Cuentas de negocio",
        description: "Cuentas bancarias y cajas.",
        actions: [
          ver("business_accounts.list"),
          accion("business_accounts.create", "Crear"),
          accion("business_accounts.edit", "Editar"),
          accion("business_accounts.delete", "Eliminar"),
        ],
      },
      {
        name: "Canales de venta",
        description: "De dónde viene cada pedido.",
        actions: [
          ver("sales_channels.list"),
          accion("sales_channels.create", "Crear"),
          accion("sales_channels.edit", "Editar"),
          accion("sales_channels.delete", "Eliminar"),
        ],
      },
      {
        name: "Usuarios",
        description: "Quién entra al sistema.",
        actions: [
          ver("users.list"),
          accion("users.create", "Crear"),
          accion("users.edit", "Editar"),
          accion("users.delete", "Eliminar"),
        ],
      },
      {
        name: "Roles",
        description: "Qué puede hacer cada quien.",
        actions: [
          ver("roles.list"),
          accion("roles.create", "Crear"),
          accion("roles.edit", "Editar"),
          accion("roles.delete", "Eliminar"),
        ],
      },
      { name: "Auditoría", description: "Quién cambió qué y cuándo.", actions: [ver("audit_log.list")] },
      {
        name: "Claude y ChatGPT",
        description: "Consultar el negocio desde un asistente.",
        actions: [
          accion("mcp.use", "Conectar"),
          ver("assistant.use", "Ver el botón en el menú"),
        ],
      },
    ],
  },
  {
    name: "Ecommerce",
    screens: [
      {
        name: "Editor de sitio",
        description: "Páginas de la tienda online.",
        actions: [
          ver("ecommerce_editor.list"),
          accion("ecommerce_editor.edit", "Editar"),
          accion("ecommerce_editor.publish", "Publicar"),
        ],
      },
      {
        name: "Galería de medios",
        description: "Fotos y videos de la tienda.",
        actions: [
          ver("ecommerce_media.list"),
          accion("ecommerce_media.create", "Subir"),
          accion("ecommerce_media.delete", "Eliminar"),
        ],
      },
      {
        name: "Edición masiva",
        description: "Cambiar muchos productos a la vez. Para guardar también hace falta «Editar» en Lista de productos.",
        actions: [
          accion("ecommerce_bulk_edit.view", "Entrar"),
        ],
      },
      {
        name: "Reclamaciones",
        description: "Libro de reclamaciones.",
        actions: [
          ver("ecommerce_claims.list", "Ver lista"),
          ver("ecommerce_claims.view", "Ver detalle"),
          accion("ecommerce_claims.edit", "Cambiar estado"),
          accion("ecommerce_claims.note", "Agregar nota interna"),
          accion("ecommerce_claims.send", "Responder"),
          accion("ecommerce_claims.download", "Exportar"),
        ],
      },
    ],
  },
  {
    name: "CRM",
    screens: [
      {
        name: "Chats",
        description: "Responder a los clientes. Incluye los canales de mensajería.",
        actions: [
          ver("crm_conversations.list"),
          accion("crm_conversations.take", "Tomar el control y responder"),
          accion("crm_conversations.stage", "Cambiar etapa"),
          accion("crm_conversations.assign", "Asignarse un chat"),
          accion("crm_conversations.assign_any", "Asignar a otros"),
          accion("crm_messaging.manage", "Configurar canales de mensajería"),
        ],
      },
      { name: "Chats Status", description: "Tablero de chats por etapa.", actions: [accion("crm_board.list", "Entrar")] },
      { name: "Rendimiento por canal", description: "Resultados de cada canal de chat.", actions: [accion("crm_channels.list", "Ver y registrar gasto")] },
      { name: "Costos por canal", description: "Gasto de cada canal de chat.", actions: [accion("crm_costs.list", "Ver y registrar gasto")] },
      {
        name: "Plantillas del chatbot",
        description: "Textos fijos que envía el bot. Solo se abre con un rol de administrador.",
        actions: [
          accion("crm_chatbot_templates.list", "Entrar"),
        ],
      },
      {
        name: "Consideraciones del chatbot",
        description: "Cómo debe responder el bot. Solo se abre con un rol de administrador.",
        actions: [
          accion("crm_chatbot_behavior.list", "Entrar"),
        ],
      },
    ],
  },
  {
    // Existen en la base pero hoy no abren nada en el ERP. Se muestran para que
    // quien ya los tenga marcados pueda verlos y quitarlos.
    name: OTHER_MODULE,
    screens: [
      {
        name: "Almacén de proveedores",
        description: "Por ahora no abre ninguna pantalla.",
        actions: [
          ver("supplier_warehouses.list"),
          accion("supplier_warehouses.create", "Crear"),
          accion("supplier_warehouses.edit", "Editar"),
        ],
      },
      { name: "Editor anterior de la tienda", description: "Por ahora no abre ninguna pantalla.", actions: [accion("ecommerce_editor.open", "Permitir")] },
      { name: "Responder conversaciones", description: "Por ahora no cambia nada: se responde con «Tomar el control» de Chats.", actions: [accion("crm_conversations.send", "Permitir")] },
      { name: "Canales de mensajería (lista)", description: "Por ahora no cambia nada: se ven con el permiso de Chats.", actions: [accion("crm_messaging.list", "Permitir")] },
      { name: "Embudo de conversaciones", description: "Por ahora no abre ninguna pantalla.", actions: [accion("crm_funnel.list", "Permitir")] },
      {
        name: "Configuración de canales de chat",
        description: "Por ahora no abre ninguna pantalla.",
        actions: [
          ver("crm_settings.list"),
          accion("crm_settings.bot_switch", "Encender o apagar el bot"),
        ],
      },
      { name: "Conectar cuenta IA", description: "Por ahora no cambia nada en el sistema.", actions: [accion("assistant.admin", "Permitir")] },
    ],
  },
];
