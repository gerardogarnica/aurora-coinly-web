import type { ReactNode } from 'react'

/** The fields of a form screen, in one centered column. */
export function FormBody({ children }: { children: ReactNode }) {
  return (
    <div className="contenedor">
      <div className="mx-auto flex max-w-xl flex-col gap-5 pt-4.5">{children}</div>
    </div>
  )
}

/** Its button, always in sight on a phone. */
export function FormFooter({ children }: { children: ReactNode }) {
  return (
    <div className="contenedor sticky bottom-0 bg-papel lg:static">
      <div className="mx-auto max-w-xl pt-4 pb-5">{children}</div>
    </div>
  )
}
