import { getErrorMessage } from '@/shared/api/error-message'

/** Why the last attempt failed, above the button that tried it. */
export function FormError({ error }: { error?: Error | null }) {
  if (!error) return null
  return (
    <p
      role="alert"
      className="mb-4 rounded-3xl border-2 border-exceso bg-exceso-claro px-5 py-3 font-semibold text-exceso"
    >
      {getErrorMessage(error)}
    </p>
  )
}
