/** For comparing what someone types: `Educación` and `educacion` are the same. */
function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

/** Whether any of the texts contains what was typed. An empty search matches everything. */
export function matchesSearch(search: string, ...texts: (string | null)[]): boolean {
  const wanted = simplify(search)
  return texts.some((text) => text !== null && simplify(text).includes(wanted))
}
