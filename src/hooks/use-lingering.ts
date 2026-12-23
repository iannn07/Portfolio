import { useEffect, useState } from 'react'

/** Keeps the last value for a moment after it goes, so it can animate out. */
export function useLingering<T>(value: T | null, ms: number): T | null {
  const [last, setLast] = useState(value)

  if (value !== null && value !== last) setLast(value)

  useEffect(() => {
    if (value !== null) return
    const timer = setTimeout(() => setLast(null), ms)

    return () => clearTimeout(timer)
  }, [value, ms])

  return value ?? last
}
