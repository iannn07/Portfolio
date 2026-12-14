import { useCallback, useEffect, useRef } from 'react'

/** Says whether the visitor last used the keyboard, not the pointer. */
export function useLastInput() {
  const keyboard = useRef(false)

  useEffect(() => {
    const onKey = () => {
      keyboard.current = true
    }
    const onPointer = () => {
      keyboard.current = false
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('pointerdown', onPointer, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('pointerdown', onPointer, true)
    }
  }, [])

  return useCallback(() => keyboard.current, [])
}
