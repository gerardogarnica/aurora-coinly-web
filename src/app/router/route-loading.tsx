import { ListSkeleton } from '@/shared/components/list-skeleton'

/** While the first screen downloads. Later ones keep the previous screen until they are here. */
export function RouteLoading() {
  return (
    <main className="flex-1">
      <h1 className="sr-only">Coinly</h1>
      <div className="h-40 bg-patina" />
      <div className="contenedor pt-5">
        <ListSkeleton />
      </div>
    </main>
  )
}
