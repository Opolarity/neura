// Los colores base y la fuente de la tienda, que salen de sus parametros:
//
//   SitePrimaryColor    botones, insignias y foco (--primary, --ring)
//   SiteSecondaryColor  fondo al pasar el cursor (--accent)
//   SiteFont            clave de fontFamilyMap que reemplaza a la fuente base
//
// Los colores los edita el ERP en Ecommerce > Edicion masiva > Colores de la
// web. Sin ellos no se emite nada y la tienda se queda con globals.css.
//
// `--secondary` no se toca a proposito: en este proyecto es el gris claro de
// fondos y huecos de imagen, no el color secundario de la marca.
//
// Copia de lib/site-theme.ts de ecommerce-overtake, para que el lienzo del
// editor y la vista previa pinten lo mismo que la tienda: si cambia una,
// cambiar la otra.

import { fontFamilyMap } from "@/modules/ecommerce/editor/lib/font-families"

const HEX_COLOR = /^#[0-9a-f]{6}$/i

const WHITE = "0 0% 100%"
const DARK = "0 0% 5%"

/**
 * El contraste minimo con el que el texto va en blanco. 3:1 es el de WCAG para
 * texto grande y controles; por debajo se usa el texto oscuro.
 */
const MIN_WHITE_CONTRAST = 3

/** El color si es un #RRGGBB valido; undefined en cualquier otro caso. */
export function parseSiteColor(value: string | null | undefined): string | undefined {
  const text = value?.trim()
  return text && HEX_COLOR.test(text) ? text.toLowerCase() : undefined
}

function channelsOf(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
}

/** "H S% L%", el formato de los tokens de globals.css. */
export function hexToHslToken(hex: string): string {
  const [r, g, b] = channelsOf(hex)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  const l = (max + min) / 2
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1))
  let h = 0
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6
    else if (max === g) h = (b - r) / delta + 2
    else h = (r - g) / delta + 4
  }
  const round = (n: number) => Math.round(n * 10) / 10
  return `${round((h * 60 + 360) % 360)} ${round(s * 100)}% ${round(l * 100)}%`
}

/** El texto que se lee encima del color: blanco, o casi negro si es claro. */
export function readableTextToken(hex: string): string {
  const [r, g, b] = channelsOf(hex).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  )
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return 1.05 / (luminance + 0.05) >= MIN_WHITE_CONTRAST ? WHITE : DARK
}

/** Las variables CSS que pisan a las de globals.css. Vacio si no hay ninguna. */
export function siteThemeVars(params: Record<string, string | undefined>): Record<string, string> {
  const vars: Record<string, string> = {}

  const primary = parseSiteColor(params.SitePrimaryColor)
  if (primary) {
    const token = hexToHslToken(primary)
    vars["--primary"] = token
    const text = readableTextToken(primary)
    vars["--primary-foreground"] = text
    vars["--ring"] = token
    vars["--cta"] = token
    vars["--cta-foreground"] = text
  }

  const secondary = parseSiteColor(params.SiteSecondaryColor)
  if (secondary) {
    vars["--accent"] = hexToHslToken(secondary)
    vars["--accent-foreground"] = readableTextToken(secondary)
  }

  const font = params.SiteFont?.trim()
  if (font && font !== "sans" && Object.keys(fontFamilyMap).includes(font)) {
    vars["--font-site"] = fontFamilyMap[font as keyof typeof fontFamilyMap]
  }

  return vars
}
