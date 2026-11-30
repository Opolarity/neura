// Selector de medios del editor: elige un archivo de Medios o sube uno nuevo,
// como el modal de medios de WordPress. Lo abre MediaUrlField desde las
// propiedades de los componentes y devuelve la URL publica del archivo.
//
// Cada campo pide un tipo: los de imagen solo ven imagenes y los de video solo
// videos, tanto en la biblioteca como al subir.
//
// Todo lo que habla con el backend esta en media-source.ts; este archivo es
// igual en el editor del ERP y en el de la tienda.

import { useCallback, useEffect, useRef, useState } from "react"
import { Check, Film, Loader2, Search, Upload } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
    getThumbnailUrl,
    listMedia,
    uploadMedia,
    useCanUploadMedia,
    useDebounce,
    type MediaItem,
    type MediaKind,
} from "./media-source"

// De 20 en 20, como el catalogo de productos de la tienda.
const PAGE_SIZE = 20

const TEXTOS: Record<MediaKind, { titulo: string; usar: string; vacio: string; subir: string }> = {
    image: {
        titulo: "Elegir imagen",
        usar: "Usar imagen",
        vacio: "No hay imágenes en Medios",
        subir: "Imágenes JPG, PNG, WebP, GIF o SVG. Se convierten a WebP al subirlas.",
    },
    video: {
        titulo: "Elegir video",
        usar: "Usar video",
        vacio: "No hay videos en Medios",
        subir: "Videos MP4 o WebM.",
    },
}

// Montarlo solo mientras esta abierto: {open && <MediaPickerDialog open ... />}.
interface MediaPickerDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    kind: MediaKind
    /** URL que tiene hoy el campo: si esta en la lista, aparece marcada. */
    currentUrl?: string
    onSelect: (url: string) => void
}

export function MediaPickerDialog({ open, onOpenChange, kind, currentUrl, onSelect }: MediaPickerDialogProps) {
    const canUpload = useCanUploadMedia()
    const textos = TEXTOS[kind]

    const [tab, setTab] = useState<"library" | "upload">("library")
    const [search, setSearch] = useState("")
    const debouncedSearch = useDebounce(search, 400)
    const [items, setItems] = useState<MediaItem[]>([])
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [selected, setSelected] = useState<MediaItem | null>(null)
    const [uploading, setUploading] = useState(false)
    const [uploadError, setUploadError] = useState<string | null>(null)

    // Una busqueda nueva deja obsoletas las respuestas que siguen en camino.
    const requestRef = useRef(0)
    const scrollRef = useRef<HTMLDivElement>(null)
    const sentinelRef = useRef<HTMLDivElement>(null)

    const load = useCallback(
        async (nextPage: number, append: boolean) => {
            const requestId = ++requestRef.current
            setLoading(true)
            setError(null)
            try {
                const result = await listMedia({ page: nextPage, size: PAGE_SIZE, search: debouncedSearch, kind })
                if (requestId !== requestRef.current) return
                setItems((prev) => (append ? [...prev, ...result.items.filter((i) => !prev.some((p) => p.id === i.id))] : result.items))
                setTotal(result.total)
                setPage(nextPage)
            } catch (err) {
                if (requestId !== requestRef.current) return
                console.error("[MediaPickerDialog] error al listar medios:", err)
                setError("No se pudo cargar Medios. Intenta de nuevo.")
            } finally {
                if (requestId === requestRef.current) setLoading(false)
            }
        },
        [debouncedSearch, kind],
    )

    // Al montar y con cada busqueda, desde la primera pagina. Quien lo usa lo
    // monta solo mientras esta abierto, asi que cada apertura empieza de cero.
    useEffect(() => {
        load(1, false)
    }, [load])

    const choose = (item: MediaItem | null) => {
        if (!item) return
        onSelect(item.url)
        onOpenChange(false)
    }

    const handleFiles = async (files: FileList | File[]) => {
        const file = Array.from(files)[0]
        if (!file || uploading) return
        if (!file.type.startsWith(`${kind}/`)) {
            setUploadError(kind === "image" ? "El archivo no es una imagen." : "El archivo no es un video.")
            return
        }
        setUploading(true)
        setUploadError(null)
        try {
            const item = await uploadMedia(file)
            // Lo subido va primero, igual que en Medios (orden por fecha).
            setItems((prev) => [item, ...prev.filter((p) => p.id !== item.id)])
            setTotal((t) => t + 1)
            setSelected(item)
            setTab("library")
        } catch (err) {
            console.error("[MediaPickerDialog] error al subir:", err)
            setUploadError("No se pudo subir el archivo. Intenta de nuevo.")
        } finally {
            setUploading(false)
        }
    }

    const hasMore = items.length < total

    // Scroll infinito, como product-catalog de la tienda: cuando el final de la
    // grilla entra en la zona visible, se pide la pagina siguiente.
    // El observador se crea de nuevo al terminar cada carga, y al crearse avisa
    // de inmediato si el final ya se ve: asi, si quien elige se quedo quieto
    // abajo o la pagina no lleno la grilla, se sigue cargando sin tener que
    // mover el scroll.
    useEffect(() => {
        const root = scrollRef.current
        const sentinel = sentinelRef.current
        if (tab !== "library" || loading || error || !hasMore || !root || !sentinel) return
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) load(page + 1, true)
            },
            { root, rootMargin: "200px" },
        )
        observer.observe(sentinel)
        return () => observer.disconnect()
    }, [tab, loading, error, hasMore, page, load])

    return (
        <Dialog open={open} onOpenChange={(next) => !uploading && onOpenChange(next)}>
            <DialogContent className="flex max-h-[85dvh] max-w-3xl flex-col gap-3 overflow-hidden p-5">
                <DialogHeader>
                    <DialogTitle className="text-base">{textos.titulo}</DialogTitle>
                    <DialogDescription className="text-xs">
                        Elige un archivo de Medios{canUpload ? " o sube uno nuevo" : ""}.
                    </DialogDescription>
                </DialogHeader>

                <Tabs
                    value={tab}
                    onValueChange={(v) => setTab(v as "library" | "upload")}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <TabsList className="w-fit">
                        <TabsTrigger value="library">Biblioteca</TabsTrigger>
                        {canUpload && <TabsTrigger value="upload">Subir archivo</TabsTrigger>}
                    </TabsList>

                    <TabsContent value="library" className="mt-3 flex min-h-0 flex-1 flex-col gap-3 data-[state=inactive]:hidden">
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Buscar por nombre"
                                className="h-9 pl-8 text-sm"
                                autoFocus
                            />
                        </div>

                        {/* El padding deja ver entero el anillo de seleccion de los bordes. */}
                        <div ref={scrollRef} className="min-h-[240px] flex-1 overflow-y-auto p-1.5">
                            {error ? (
                                <div className="flex h-full flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                                    <p>{error}</p>
                                    <Button size="sm" variant="outline" onClick={() => load(1, false)}>
                                        Reintentar
                                    </Button>
                                </div>
                            ) : !loading && items.length === 0 ? (
                                <div className="flex h-full items-center justify-center py-12 text-sm text-muted-foreground">
                                    {debouncedSearch.trim() ? "Ningún archivo coincide con la búsqueda" : textos.vacio}
                                </div>
                            ) : (
                                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                                    {items.map((item) => (
                                        <MediaTile
                                            key={item.id}
                                            item={item}
                                            selected={selected?.id === item.id}
                                            current={!!currentUrl && currentUrl === item.url}
                                            onClick={() => setSelected(item)}
                                            onDoubleClick={() => choose(item)}
                                        />
                                    ))}
                                </div>
                            )}

                            <div ref={sentinelRef} className="h-px" aria-hidden />

                            {loading && (
                                <div className="flex justify-center py-4">
                                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                                </div>
                            )}
                        </div>
                    </TabsContent>

                    {canUpload && (
                        <TabsContent value="upload" className="mt-3 data-[state=inactive]:hidden">
                            <UploadArea
                                kind={kind}
                                hint={textos.subir}
                                uploading={uploading}
                                error={uploadError}
                                onFiles={handleFiles}
                            />
                        </TabsContent>
                    )}
                </Tabs>

                <DialogFooter className="flex-row items-center gap-2 sm:justify-between">
                    <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                        {selected ? selected.name : "Ningún archivo seleccionado"}
                    </p>
                    <div className="flex shrink-0 gap-2">
                        <Button size="sm" variant="outline" onClick={() => onOpenChange(false)} disabled={uploading}>
                            Cancelar
                        </Button>
                        <Button size="sm" onClick={() => choose(selected)} disabled={!selected || uploading}>
                            {textos.usar}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

function MediaTile({
    item,
    selected,
    current,
    onClick,
    onDoubleClick,
}: {
    item: MediaItem
    selected: boolean
    current: boolean
    onClick: () => void
    onDoubleClick: () => void
}) {
    const isVideo = item.mimetype?.startsWith("video/")
    return (
        <button
            type="button"
            title={item.name}
            onClick={onClick}
            onDoubleClick={onDoubleClick}
            className={`group relative block aspect-square w-full overflow-hidden rounded-md border bg-muted outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring ${
                selected ? "ring-2 ring-primary ring-offset-1" : "hover:ring-2 hover:ring-primary/40"
            }`}
        >
            {isVideo ? (
                <>
                    {/* Solo el primer cuadro: sin sonido y sin descargar el video entero. */}
                    <video src={item.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                    <Film className="absolute bottom-1 left-1 h-4 w-4 text-white drop-shadow" />
                </>
            ) : (
                <img
                    src={getThumbnailUrl(item.url, { size: 240 })}
                    alt={item.name}
                    // Sin loading="lazy": dentro del scroll del modal el navegador
                    // no las pedia hasta mover el scroll. Ya llegan de 20 en 20.
                    decoding="async"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                        // imgproxy rechaza fuentes muy grandes: se cae al original.
                        const img = e.currentTarget
                        if (img.dataset.fallback) return
                        img.dataset.fallback = "1"
                        img.src = item.url
                    }}
                />
            )}
            {(selected || current) && (
                <span
                    className={`absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full ${
                        selected ? "bg-primary text-primary-foreground" : "bg-background/90 text-foreground"
                    }`}
                    title={current ? "En uso en este campo" : undefined}
                >
                    <Check className="h-3 w-3" />
                </span>
            )}
        </button>
    )
}

function UploadArea({
    kind,
    hint,
    uploading,
    error,
    onFiles,
}: {
    kind: MediaKind
    hint: string
    uploading: boolean
    error: string | null
    onFiles: (files: FileList | File[]) => void
}) {
    const [dragOver, setDragOver] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)

    return (
        <div className="flex flex-col gap-2">
            <div
                role="button"
                tabIndex={0}
                onClick={() => !uploading && inputRef.current?.click()}
                onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && !uploading) {
                        e.preventDefault()
                        inputRef.current?.click()
                    }
                }}
                onDragOver={(e) => {
                    e.preventDefault()
                    setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                    e.preventDefault()
                    setDragOver(false)
                    if (!uploading) onFiles(e.dataTransfer.files)
                }}
                className={`flex min-h-[220px] cursor-pointer select-none flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                    dragOver ? "border-primary bg-primary/5" : "border-border bg-muted/30 hover:border-muted-foreground/40"
                } ${uploading ? "pointer-events-none opacity-60" : ""}`}
            >
                {uploading ? (
                    <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
                ) : (
                    <Upload className="h-7 w-7 text-muted-foreground" />
                )}
                <p className="text-sm font-medium text-foreground">
                    {uploading ? "Subiendo archivo..." : "Arrastra un archivo aquí o haz clic para elegirlo"}
                </p>
                <p className="text-xs text-muted-foreground">{hint}</p>
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
            <input
                ref={inputRef}
                type="file"
                accept={`${kind}/*`}
                className="hidden"
                onChange={(e) => {
                    if (e.target.files?.length) onFiles(e.target.files)
                    e.target.value = ""
                }}
            />
        </div>
    )
}
