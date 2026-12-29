import { useLocation } from 'react-router-dom'

/** For the `state` of a link to a screen that several others open: it will come back to this one. */
export function useOriginState(): { from: string } {
  const { pathname, search } = useLocation()
  return { from: pathname + search }
}

/** Where such a screen goes when it closes. The fallback is for whoever opens it by its address. */
export function useOrigin(fallback: string): string {
  const state = useLocation().state as { from?: string } | null
  return state?.from ?? fallback
}
