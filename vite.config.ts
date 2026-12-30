import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'API_')

  return {
    plugins: [tailwindcss(), react()],
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, './src') },
    },
    server: {
      // In development the app calls the API on its own origin, so no CORS setup is needed.
      proxy: {
        '/api/v1/coinly': {
          target: env.API_PROXY_TARGET || 'https://localhost:5001',
          changeOrigin: true,
          secure: false,
        },
      },
    },
  }
})
