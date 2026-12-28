import { QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError } from './api-client'

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      // The screen keeps what it had, which may be out of date. Without data, it says so itself.
      const isSignedOut = error instanceof ApiError && error.status === 401
      if (query.state.data === undefined || isSignedOut) return
      toast.error('No pudimos actualizar tus datos. Ves lo último que cargamos.', { id: 'stale-data' })
    },
  }),
  defaultOptions: {
    queries: {
      // By default, a request made offline waits in silence. This way it fails and the screen says why.
      networkMode: 'always',
      refetchOnReconnect: true,
      // A 4xx will fail again; anything else gets one more chance.
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 1,
      staleTime: 1000 * 60,
    },
    mutations: { networkMode: 'always' },
  },
})
