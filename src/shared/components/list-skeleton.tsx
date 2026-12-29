/** The shape of a list while it loads. */
export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Cargando" className="animate-pulse">
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex h-14 items-center gap-3">
          <span className="size-10 rounded-full bg-patina-clara" />
          <span className="h-4 w-2/5 rounded-full bg-patina-clara" />
        </div>
      ))}
    </div>
  )
}
