import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createOrbitPace, runWhileVisible } from '../solar-system/view'

describe('running only while visible', () => {
  let report: (...onScreen: boolean[]) => void

  beforeEach(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(
          callback: (entries: { isIntersecting: boolean }[]) => void,
        ) {
          report = (...states) =>
            callback(states.map((isIntersecting) => ({ isIntersecting })))
        }
        observe() {}
        disconnect() {}
      },
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  const framesWithin = async (ms: number, frame: ReturnType<typeof vi.fn>) => {
    frame.mockClear()
    await new Promise((done) => setTimeout(done, ms))
    return frame.mock.calls.length
  }

  it('keeps running when hidden and visible are reported together', async () => {
    const frame = vi.fn()
    const stop = runWhileVisible(document.body, frame)
    report(false, true)
    expect(await framesWithin(120, frame)).toBeGreaterThan(1)
    stop()
  })

  it('still pauses off screen', async () => {
    const frame = vi.fn()
    const stop = runWhileVisible(document.body, frame)
    report(true, false)
    expect(await framesWithin(120, frame)).toBe(0)
    stop()
  })
})

describe('orbit pace', () => {
  it('slows near the pointer but never stops the system', () => {
    const pace = createOrbitPace()
    let now = 0
    for (let i = 0; i < 600; i++) now = pace(true, 1 / 60)
    expect(now).toBeGreaterThan(0.1)
    expect(now).toBeLessThan(0.5)
  })
})
