/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origin of the Coinly API. Unset in development, where Vite proxies it. See `.env.example`. */
  readonly VITE_API_BASE_URL?: string
  /** Deployment environment, baked in at build time. Absent means `development`. */
  readonly VITE_APP_ENV?: 'development' | 'staging' | 'production'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
