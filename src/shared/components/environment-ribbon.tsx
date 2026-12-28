import { useEffect } from 'react'
import { IS_STAGING } from '@/shared/constants/app-env'

/** Marks a site that isn't production, so nobody records real money in it by mistake. */
export function EnvironmentRibbon() {
  const label = IS_STAGING ? 'Entorno de pruebas' : 'Desarrollo'

  useEffect(() => {
    const title = document.title
    document.title = `[${label}] ${title}`
    return () => {
      document.title = title
    }
  }, [label])

  return <p className="bg-tinta py-1 text-center text-[0.8125rem] font-semibold text-papel">{label}</p>
}
