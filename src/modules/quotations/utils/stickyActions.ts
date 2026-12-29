/**
 * La columna de acciones, fija a la derecha: la tabla puede ser más ancha que
 * la pantalla. Fondo opaco con el tono de su fila (neura-styles, parte 2).
 */
export const STICKY_ACTIONS_HEAD = "right-0 z-20 text-center";
export const STICKY_ACTIONS_CELL =
  "sticky right-0 z-[1] bg-background text-center " +
  "[tr:nth-child(even)>&]:[background-image:linear-gradient(hsl(var(--muted)/0.5),hsl(var(--muted)/0.5))] " +
  "[tr:hover>&]:bg-muted [tr:hover>&]:[background-image:none]";
