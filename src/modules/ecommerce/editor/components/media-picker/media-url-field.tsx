// Campo de imagen o video de las propiedades de un componente: la URL sigue
// siendo editable (se puede pegar un enlace externo) y el boton abre el
// selector de Medios para elegir o subir el archivo.

import { useState } from "react"
import { Film, ImageIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MediaPickerDialog } from "./media-picker-dialog"
import { getThumbnailUrl, type MediaKind } from "./media-source"

interface MediaUrlFieldProps {
    value: string | undefined
    onChange: (url: string) => void
    kind?: MediaKind
    id?: string
    placeholder?: string
}

export function MediaUrlField({ value, onChange, kind = "image", id, placeholder }: MediaUrlFieldProps) {
    const [open, setOpen] = useState(false)
    const [previewFailed, setPreviewFailed] = useState<string | null>(null)
    const url = value ?? ""
    const label = kind === "image" ? "Elegir imagen de Medios" : "Elegir video de Medios"
    const showPreview = kind === "image" && url !== "" && previewFailed !== url

    return (
        <div className="flex items-center gap-1.5">
            {showPreview && (
                <img
                    src={getThumbnailUrl(url, { size: 64 })}
                    alt=""
                    className="h-8 w-8 shrink-0 rounded border bg-muted object-cover"
                    onError={() => setPreviewFailed(url)}
                />
            )}
            <Input
                id={id}
                type="url"
                className="h-8 min-w-0 flex-1 text-[12px] md:text-[12px]"
                placeholder={placeholder ?? (kind === "image" ? "https://ejemplo.com/imagen.jpg" : "https://ejemplo.com/video.mp4")}
                value={url}
                onChange={(e) => onChange(e.target.value)}
            />
            <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 shrink-0"
                title={label}
                aria-label={label}
                onClick={() => setOpen(true)}
            >
                {kind === "image" ? <ImageIcon className="h-4 w-4" /> : <Film className="h-4 w-4" />}
            </Button>
            {open && (
                <MediaPickerDialog
                    open={open}
                    onOpenChange={setOpen}
                    kind={kind}
                    currentUrl={url}
                    onSelect={onChange}
                />
            )}
        </div>
    )
}
