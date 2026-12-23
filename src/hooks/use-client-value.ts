import { useCallback, useSyncExternalStore } from 'react'

const never = () => () => {}

/** Reads a browser-only value that does not change; undefined on the server. */
export function useClientValue<T>(read: () => T): T | undefined {
  return useSyncExternalStore(never, read, () => undefined)
}

/** undefined on the server, so callers can wait instead of guessing a layout. */
export function useMediaQuery(query: string): boolean | undefined {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mq = window.matchMedia(query)

      mq.addEventListener('change', onChange)

      return () => mq.removeEventListener('change', onChange)
    },
    [query]
  )

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => undefined
  )
}
