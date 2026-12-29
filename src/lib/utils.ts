import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/** Without this it takes our sizes for colors, and `text-nota text-tinta-suave` loses the size. */
const twMerge = extendTailwindMerge({ extend: { theme: { text: ['nota', 'cuerpo'] } } })

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
