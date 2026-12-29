/** Gabarito's average letter and figure, as a part of the font size. */
const LETTER = 0.51
const FIGURE = 0.56
const MIN_FONT = 13
const MAX_FONT = 17

/** `Transporte y vehículos` → `Transporte`. The whole name is in the link and in the list. */
const shorten = (name: string) => name.split(/ (?:y|e) /)[0]

interface CoinLabel {
  /** One or two lines. None when the name doesn't fit: the icon and the color still tell it. */
  lines: string[]
  fontSize: number
  amountSize: number
}

/** The two lines whose longest one is the shortest. */
function breakInTwo(name: string): string[] | null {
  const words = name.split(' ')
  const options = words.slice(1).map((_, index) => [words.slice(0, index + 1).join(' '), words.slice(index + 1).join(' ')])
  const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length))
  return options.toSorted((a, b) => longest(a) - longest(b))[0] ?? null
}

/** What fits inside a coin, without measuring the text: it would have to be drawn first. */
export function fitCoinLabel(name: string, amount: string, radius: number): CoinLabel {
  const room = radius * 2 * 0.86
  const sizeFor = (lines: string[]) => Math.floor(room / (Math.max(...lines.map((line) => line.length)) * LETTER))
  const amountSize = Math.max(
    MIN_FONT,
    Math.min(radius > 60 ? 22 : radius > 46 ? 18 : 16, Math.floor(room / (amount.length * FIGURE))),
  )

  const oneLine = [shorten(name)]
  if (sizeFor(oneLine) >= MIN_FONT) return { lines: oneLine, fontSize: Math.min(MAX_FONT, sizeFor(oneLine)), amountSize }
  const twoLines = radius >= 44 ? breakInTwo(oneLine[0]) : null
  if (twoLines && sizeFor(twoLines) >= MIN_FONT) {
    return { lines: twoLines, fontSize: Math.min(MAX_FONT - 2, sizeFor(twoLines)), amountSize }
  }
  return { lines: [], fontSize: MIN_FONT, amountSize }
}
