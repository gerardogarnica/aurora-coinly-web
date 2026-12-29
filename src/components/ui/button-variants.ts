import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-full border-2 font-semibold whitespace-nowrap transition-colors select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-55 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        /** The main action of a screen. At most one is visible at a time. */
        principal: 'border-tinta bg-oro font-bold hover:bg-[color-mix(in_oklab,var(--color-oro),white_30%)]',
        secundario: 'border-borde bg-papel hover:border-tinta',
      },
      size: {
        md: 'h-11 px-4 text-base',
        lg: 'h-[3.125rem] px-6 text-lg',
      },
    },
    defaultVariants: { variant: 'secundario', size: 'md' },
  },
)
