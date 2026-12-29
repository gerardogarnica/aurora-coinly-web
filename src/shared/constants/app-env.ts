/**
 * Baked in at build time from `VITE_APP_ENV`. `import.meta.env.MODE` is `production` in staging
 * too, so it can't tell them apart. An unknown value counts as non-production: a site that forgets
 * the variable must show the ribbon, never pass itself off as production.
 */
export const IS_PRODUCTION = import.meta.env.VITE_APP_ENV === 'production'
export const IS_STAGING = import.meta.env.VITE_APP_ENV === 'staging'
