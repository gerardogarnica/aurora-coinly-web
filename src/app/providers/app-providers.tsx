import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { queryClient } from '@/shared/api/query-client'
import { EnvironmentRibbon } from '@/shared/components/environment-ribbon'
import { IS_PRODUCTION } from '@/shared/constants/app-env'

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-dvh flex-col">
        {!IS_PRODUCTION && <EnvironmentRibbon />}
        {children}
      </div>
      <Toaster
        position="top-center"
        containerAriaLabel="Avisos"
        toastOptions={{
          unstyled: true,
          classNames: {
            toast:
              'flex w-full items-center gap-3 rounded-3xl border-2 border-tinta bg-papel px-5 py-3 font-sans font-semibold text-tinta',
            error: 'text-exceso',
          },
        }}
      />
    </QueryClientProvider>
  )
}
