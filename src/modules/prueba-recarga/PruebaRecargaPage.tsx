// prueba-config: página pública para probar en demo la recarga por chunks de
// un build anterior. Se quita de develop (git revert) al terminar las pruebas.
import { Component, Suspense, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lazyWithReload, withStaleChunkReload } from "@/lib/staleChunkReload";
import { printDocument } from "@/modules/print-templates/print/printDocument";
import { PRUEBA_BUILD } from "./pruebaBuild";

const PruebaChunk = lazyWithReload(() => import("./PruebaChunk"));
const PruebaChunkRoto = lazyWithReload(() => import("./PruebaChunkRoto"));

// Cada carga completa de la página (también las recargas) suma una.
const CARGAS_KEY = "prueba:cargas";
const cargas = (() => {
  try {
    const previas = JSON.parse(window.sessionStorage.getItem(CARGAS_KEY) ?? "[]") as string[];
    const todas = [...previas, new Date().toLocaleTimeString()];
    window.sessionStorage.setItem(CARGAS_KEY, JSON.stringify(todas));
    return todas;
  } catch {
    return ["(sin sessionStorage)"];
  }
})();

function leerMarcaRecarga(): string {
  try {
    const marca = Number(window.sessionStorage.getItem("neura:stale-chunk-reload-at"));
    return marca ? new Date(marca).toLocaleTimeString() : "ninguna";
  } catch {
    return "(sin sessionStorage)";
  }
}

class Atrapa extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <p data-prueba="error" className="rounded border border-red-600 p-2 text-sm text-red-700">
          Error mostrado sin recargar: {this.state.error.name}: {this.state.error.message}
        </p>
      );
    }
    return this.props.children;
  }
}

function Bomba(): ReactNode {
  throw new Error("Error de render de prueba");
}

type Caso = "lazy" | "roto" | "bomba" | null;

export default function PruebaRecargaPage() {
  const [caso, setCaso] = useState<Caso>(null);
  const [resultado, setResultado] = useState("");
  const [texto, setTexto] = useState("");

  const simularChunkInexistente = () => {
    setResultado("Pidiendo un chunk que no existe…");
    withStaleChunkReload(
      () => import(/* @vite-ignore */ `/assets/prueba-no-existe-${Date.now()}.js`),
    ).then(
      () => setResultado("Inesperado: el chunk inexistente cargó"),
      (error: unknown) => setResultado(`Error mostrado sin recargar: ${String(error)}`),
    );
  };

  const errorNormalEnImport = () => {
    withStaleChunkReload(() =>
      Promise.reject(new TypeError("Cannot read properties of undefined (reading 'prueba')")),
    ).then(
      () => setResultado("Inesperado: resolvió"),
      (error: unknown) => setResultado(`Error mostrado sin recargar: ${String(error)}`),
    );
  };

  const imprimir = () => {
    setResultado("Imprimiendo…");
    printDocument("barcode_label", {}, { fileName: "prueba-recarga" }).then((ok) =>
      setResultado(`Impresión resuelta: ${ok ? "PDF listo" : "falló o se canceló"}`),
    );
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">Prueba de recarga por chunks viejos</h1>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="font-medium">Build de la página</dt>
        <dd data-prueba="build">{PRUEBA_BUILD}</dd>
        <dt className="font-medium">Script de entrada</dt>
        <dd className="break-all" data-prueba="entrada">
          {document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src ?? "?"}
        </dd>
        <dt className="font-medium">Cargas de esta pestaña</dt>
        <dd data-prueba="cargas">
          {cargas.length}: {cargas.join(", ")}
        </dd>
        <dt className="font-medium">Última recarga automática</dt>
        <dd data-prueba="marca">{leerMarcaRecarga()}</dd>
      </dl>

      <label className="block space-y-1 text-sm">
        <span className="font-medium">Formulario de prueba (¿se conserva?)</span>
        <Input data-prueba="texto" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>

      <div className="flex flex-wrap gap-2">
        <Button data-prueba="btn-lazy" variant="outline" onClick={() => setCaso("lazy")}>
          1. Componente lazy
        </Button>
        <Button data-prueba="btn-inexistente" variant="outline" onClick={simularChunkInexistente}>
          2. Simular chunk inexistente
        </Button>
        <Button data-prueba="btn-roto" variant="outline" onClick={() => setCaso("roto")}>
          3. Lazy con error JS normal
        </Button>
        <Button data-prueba="btn-bomba" variant="outline" onClick={() => setCaso("bomba")}>
          4. Error de render normal
        </Button>
        <Button data-prueba="btn-import-error" variant="outline" onClick={errorNormalEnImport}>
          5. Error JS normal en un import
        </Button>
        <Button data-prueba="btn-imprimir" variant="outline" onClick={imprimir}>
          6. Imprimir
        </Button>
      </div>

      <p data-prueba="resultado" className="text-sm">{resultado}</p>

      <Atrapa key={caso ?? "nada"}>
        <Suspense fallback={<p data-prueba="cargando" className="text-sm">Cargando chunk…</p>}>
          {caso === "lazy" && <PruebaChunk />}
          {caso === "roto" && <PruebaChunkRoto />}
          {caso === "bomba" && <Bomba />}
        </Suspense>
      </Atrapa>
    </div>
  );
}
