import { useEffect } from 'react'
import { useMatches } from 'react-router-dom'
import { IS_PRODUCTION, IS_STAGING } from '@/shared/constants/app-env'
import type { RouteHandle } from './route-handle'

const PREFIX = IS_PRODUCTION ? '' : IS_STAGING ? '[Entorno de pruebas] ' : '[Desarrollo] '

/** Names the browser tab after the open screen, from the `title` in its route's handle. */
export function usePageTitle() {
  const title = useMatches()
    .map((match) => (match.handle as RouteHandle | undefined)?.title)
    .findLast(Boolean)

  useEffect(() => {
    document.title = PREFIX + (title ? `${title} · Coinly` : 'Coinly')
  }, [title])

  return title
}
