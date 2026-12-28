/** What a route tells the app shell, in its `handle`. */
export interface RouteHandle {
  /** The name of the screen, for the browser tab and for screen readers. */
  title?: string
  hideMobileNav?: boolean
}
