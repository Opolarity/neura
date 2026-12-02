// prueba-config: chunk aparte que se carga con lazyWithReload.
import { PRUEBA_BUILD } from "./pruebaBuild";

export default function PruebaChunk() {
  return (
    <p className="rounded border border-green-600 p-2 text-sm text-green-700">
      Chunk lazy cargado (build {PRUEBA_BUILD}).
    </p>
  );
}
