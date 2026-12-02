// Primer import a proposito: el RUM parchea fetch antes de que se cree el cliente de Supabase.
import "./lib/rum";
import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import "./index.css";

// Los chunks de un build anterior (pestaña abierta durante un deploy) los
// maneja cada import dinámico: ver lib/staleChunkReload.ts. No hay listener
// global de `vite:preloadError` a propósito: también recargaría al imprimir.

createRoot(document.getElementById("root")!).render(<App />);
