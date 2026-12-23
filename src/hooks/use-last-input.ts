import { useCallback, useEffect, useRef } from 'react'

/**
 * Says whether the visitor last used the keyboard, not the pointer. Also kept
 * on <html data-input>, so that CSS shows focus rings to keyboard users only.
 */
export function useLastInput() {
  const keyboard = useRef(false)

  useEffect(() => {
    const onKey = () => {
      keyboard.current = true
      document.documentElement.dataset.input = 'keyboard'
    }

    const onPointer = () => {
      keyboard.current = false
      document.documentElement.dataset.input = 'pointer'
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
