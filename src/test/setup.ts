import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { useAuthStore } from '@/app/store/auth.store'
import { queryClient } from '@/shared/api/query-client'
import { server } from './msw-server'

// The first test of a file also loads its screens, which takes longer than the default second in CI.
configure({ asyncUtilTimeout: 4000 })

// jsdom has no scrolling, and the router restores its position on every screen.
window.scrollTo = () => {}

// jsdom lays nothing out, so there is never a size to observe.
window.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// A request no handler covers fails the test instead of reaching the network.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

afterEach(() => {
  server.resetHandlers()
  // Without `globals`, Testing Library can't register its own cleanup.
  cleanup()
  useAuthStore.setState({ user: null })
  queryClient.clear()
  localStorage.clear()
})

afterAll(() => server.close())
