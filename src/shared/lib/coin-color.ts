/** The design's `tinta`. Every icon and text on a coin or a box is this color. */
const INK = '#0c2b2c'

/** `patina-pila`: for a color the API sent that isn't a hex color. */
const FALLBACK = '#e3efeb'

/** The tones approved in the design for the colors of the API's starter catalog. */
const CATALOG_TONES: Record<string, string> = {
  '#6366f1': '#9496ff',
  '#f59e0b': '#ffc044',
  '#22c55e': '#4fce7d',
  '#f97316': '#ff9447',
  '#3b82f6': '#6aa6ff',
  '#ef4444': '#ff8d8d',
  '#0ea5e9': '#6cc8f5',
  '#ec4899': '#f683b9',
  '#14b8a6': '#3fcdb9',
  '#8b5cf6': '#b69bff',
  '#64748b': '#a3b0c2',
  '#a16207': '#d3a548',
  '#78716c': '#b5aea6',
  '#84cc16': '#b5e25c',
}

/** Above the 4.5 of WCAG AA, so the coins also look as light as the ones in the design. */
const MIN_CONTRAST = 5.8

type Rgb = [number, number, number]

function toRgb(hex: string): Rgb {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
}

function toHex(rgb: Rgb): string {
  return `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((channel) => {
    const c = channel / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastWithInk(hex: string): number {
  const [light, dark] = [luminance(toRgb(hex)), luminance(toRgb(INK))].sort((a, b) => b - a)
  return (light + 0.05) / (dark + 0.05)
}

/** The inner edge of a real coin, for the big ones. */
export function coinEdge(fill: string): string {
  return `inset 0 0 0 4px ${fill}, inset 0 0 0 5.5px rgb(12 43 44 / 0.33)`
}

/**
 * The color of a category or an account, lightened just enough to read ink on it. People choose
 * these colors, so any hex can come from the API, black included.
 */
export function toCoinColor(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return FALLBACK

  const tone = CATALOG_TONES[hex.toLowerCase()]
  if (tone) return tone

  const base = toRgb(hex)
  for (let white = 0; white < 1; white += 0.05) {
    const mixed = toHex(base.map((channel) => channel + (255 - channel) * white) as Rgb)
    if (contrastWithInk(mixed) >= MIN_CONTRAST) return mixed
  }
  return '#ffffff'
}
