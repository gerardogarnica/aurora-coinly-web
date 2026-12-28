import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Opening another screen doesn't reload the page, so the focus would stay on the menu or get lost.
 * This moves it to the content, unless the new screen already took it, as a form's first field does.
 */
export function useMainFocus() {
  const ref = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const previous = useRef(pathname)

  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname

    const active = document.activeElement
    // On a phone, opening an item hides the list the focus was in.
    const isVisible = active?.checkVisibility?.() ?? true
    if (!ref.current?.contains(active) || !isVisible) ref.current?.focus({ preventScroll: true })
  }, [pathname])

  return ref
}
