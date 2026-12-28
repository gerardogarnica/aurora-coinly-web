/** The design's `tinta`. Every icon and text on a coin or a box is this color. */
const INK = '#0c2b2c'

/** `patina-pila`: for a color the API sent that isn't a hex color. */
const FALLBACK = '#e3efeb'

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

/**
 * The color of a category or an account, lightened just enough to read ink on it. People choose
 * these colors, so any hex can come from the API, black included.
 */
export function toCoinColor(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return FALLBACK

  const base = toRgb(hex)
  for (let white = 0; white < 1; white += 0.05) {
    const mixed = toHex(base.map((channel) => channel + (255 - channel) * white) as Rgb)
    if (contrastWithInk(mixed) >= MIN_CONTRAST) return mixed
  }
  return '#ffffff'
}
