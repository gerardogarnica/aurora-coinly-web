import { useSearchParams } from 'react-router-dom'
import { readFilters, writeFilters, type Filters } from '../lib/filters'

export function useFilters(): [Filters, (changes: Partial<Filters>) => void] {
  const [searchParams, setSearchParams] = useSearchParams()

  return [
    readFilters(searchParams),
    // Replaces the address: each letter of a search isn't a place to go back to.
    (changes) => setSearchParams((params) => writeFilters(params, changes), { replace: true }),
  ]
}
