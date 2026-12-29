/** Where to go after signing in again. A query param, because the session ends with a full reload. */
export const RETURN_TO_PARAM = 'returnTo'

export const LOGIN_PATH = '/acceso'
export const HOME_PATH = '/inicio'

export function buildLoginPath(target: string): string {
  if (target === '/' || target === HOME_PATH || target.startsWith(LOGIN_PATH)) return LOGIN_PATH
  return `${LOGIN_PATH}?${new URLSearchParams({ [RETURN_TO_PARAM]: target })}`
}

/**
 * The `returnTo` value if it points inside this app, else `null`. Anyone can send a link with it,
 * and `//evil.com` or `/\evil.com` leave the site, so only same-origin paths pass.
 */
export function getSafeReturnTo(raw: string | null): string | null {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return null

  const url = new URL(raw, window.location.origin)
  if (url.origin !== window.location.origin || url.pathname.startsWith(LOGIN_PATH)) return null

  return `${url.pathname}${url.search}${url.hash}`
}
