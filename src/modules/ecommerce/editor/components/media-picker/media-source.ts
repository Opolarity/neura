// De donde saca y donde sube el selector de medios. Es el unico archivo del
// selector que cambia entre el editor del ERP y el de la tienda: aqui se usa la
// sesion del ERP (edge function get-visual-edits y subida directa a storage);
// en la tienda, la ruta /api/editor/medios con la cookie del editor.

import { useAuth } from "@/modules/auth"
import { getVisualEdits } from "@/modules/ecommerce/services/MediaGallery.service"
import { uploadMedio } from "@/modules/ecommerce/services/medios.service"

export { getThumbnailUrl } from "@/modules/ecommerce/utils/mediaThumbnail"
export { useDebounce } from "@/modules/ecommerce/editor/hooks/use-debounce"

export type MediaKind = "image" | "video"

export interface MediaItem {
    id: number
    name: string
    url: string
    mimetype: string | null
}

export interface MediaPage {
    items: MediaItem[]
    total: number
}

export async function listMedia(params: {
    page: number
    size: number
    search: string
    kind: MediaKind
}): Promise<MediaPage> {
    const response = await getVisualEdits({
        page: params.page,
        size: params.size,
        search: params.search.trim() || null,
        kind: params.kind,
    })
    return {
        items: (response.data ?? []).map(({ id, name, url, mimetype }) => ({ id, name, url, mimetype })),
        total: response.page?.total ?? 0,
    }
}

// Convierte la imagen a WebP (perfil banner), la deja en Medios y la devuelve.
export async function uploadMedia(file: File): Promise<MediaItem> {
    const { id, name, url, mimetype } = await uploadMedio(file)
    return { id, name, url, mimetype }
}

// Subir a Medios pide el mismo permiso que en la pantalla de Medios.
export function useCanUploadMedia(): boolean {
    const { permissionCodes, permissionsLoading } = useAuth()
    return !permissionsLoading && permissionCodes.includes("ecommerce_media.create")
}
