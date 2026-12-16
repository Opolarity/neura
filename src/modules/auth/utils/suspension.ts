/**
 * Servicio suspendido: OPOLARITY dio de baja a la empresa desde Tasks. El aviso
 * se deja en sessionStorage porque quien lo detecta es la sesión abierta y quien
 * lo muestra es el login, ya sin sesión.
 */
export const SUSPENDED_MESSAGE =
  "Servicio suspendido. Comunícate con Neura por WhatsApp al +51 938 544 465.";

/** Cada cuánto una sesión abierta vuelve a preguntar si sigue habilitada. */
export const SUSPENSION_CHECK_MS = 60 * 1000;

const KEY = "erp-suspended";

export function markSuspended() {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    // Sin sessionStorage solo se pierde el aviso: el acceso se corta igual.
  }
}

export function isMarkedSuspended(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function clearSuspended() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Igual que arriba.
  }
}
