import { beforeEach, describe, expect, it, vi } from 'vitest'
import { INTRO_SCRIPT } from '../intro'

// The script the page runs before it first paints.
const visit = (hash = '') => {
  delete document.documentElement.dataset.intro
  window.history.replaceState(null, '', `/home${hash}`)
  new Function(INTRO_SCRIPT)()
  return document.documentElement.dataset.intro
}

describe('deciding to play the intro', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  it('plays on the first visit of a session only', () => {
    expect(visit()).toBe('waiting')
    expect(visit()).toBeUndefined()
  })

  it('never plays under reduced motion', () => {
    vi.mocked(window.matchMedia).mockReturnValue({
      matches: true,
    } as MediaQueryList)
    expect(visit()).toBeUndefined()
  })

  it('gives way to a deep link', () => {
    expect(visit('#work')).toBeUndefined()
  })

  it.each(['keydown', 'pointerdown'])(
    'stops waiting for the scene on the first %s',
    (type) => {
      expect(visit()).toBe('waiting')
      window.dispatchEvent(new Event(type))
      expect(document.documentElement.dataset.intro).toBeUndefined()
    },
  )

  it('shows the name anyway when the scene never starts', () => {
    vi.useFakeTimers()
    expect(visit()).toBe('waiting')
    vi.advanceTimersByTime(3000)
    expect(document.documentElement.dataset.intro).toBeUndefined()
    vi.useRealTimers()
  })
})
