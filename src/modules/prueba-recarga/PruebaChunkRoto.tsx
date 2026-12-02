// prueba-config: un chunk que existe pero falla al evaluarse con un error JS normal.
import { PRUEBA_BUILD } from "./pruebaBuild";

const datos = (globalThis as unknown as { __pruebaNoExiste?: { valor: string } }).__pruebaNoExiste;
if (!datos) throw new TypeError(`Error de prueba al evaluar el modulo (build ${PRUEBA_BUILD})`);

export default function PruebaChunkRoto() {
  return <p>{datos.valor}</p>;
}
