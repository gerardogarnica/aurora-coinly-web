import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// A negative UTC offset with no DST (the same as Ecuador), so the "previous day" bug of parsing
// `YYYY-MM-DD` as UTC midnight reproduces on every machine and in CI.
process.env.TZ = 'America/Guayaquil'

export default defineConfig((env) =>
  mergeConfig(
    viteConfig(env),
    defineConfig({
      test: {
        environment: 'jsdom',
        include: ['src/**/*.test.{ts,tsx}'],
        setupFiles: ['./src/test/setup.ts'],
        // api-client reads VITE_API_BASE_URL once at import; this also keeps tests off .env.local.
        env: { VITE_API_BASE_URL: 'http://api.test', VITE_APP_ENV: 'production' },
        unstubGlobals: true,
        restoreMocks: true,
      },
    }),
  ),
)
