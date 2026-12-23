import { act, fireEvent, render, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PLANETS } from '@/constants/solarSystem'
import { createSolarScene } from '@/lib/solar-system/scene'
import { SUN } from '@/lib/solar-system/view'
import SolarSystem from '../SolarSystem'

// The scene needs WebGL, which jsdom lacks. Tests of the CSS system skip it.
vi.mock('@/lib/solar-system/scene', () => ({ createSolarScene: vi.fn() }))

const drawing = () => document.querySelector('.system')!.firstElementChild

const system = (
  handlers: {
    onOpen: (id: string) => void
    onHover: (index: number | null) => void
    onPlay: () => void
  },
  scene = false
) => (
  <div>
    <SolarSystem scene={scene} section={null} preview={null} {...handlers} />
  </div>
)

/** Where the CSS system drew a planet, once its first frames have run. */
const planetAt = async (index: number) => {
  const planet = document.querySelectorAll<HTMLElement>('.flat-planet')[index]

  await waitFor(() => expect(planet.style.transform).not.toBe(''))

  return planet.style.transform.match(/[\d.]+/g)!.map(Number)
}

const handlers = () => ({ onOpen: vi.fn(), onHover: vi.fn(), onPlay: vi.fn() })

beforeEach(() => {
  // jsdom measures nothing; the system needs a size before it places planets.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600)
})

describe('when the page renders again', () => {
  // Minifiers may inline a handler into the component that uses it, which makes
  // it a new function on every render: hovering then rebuilt the whole scene.
  it('keeps the same drawing, even with new handlers', async () => {
    const { rerender } = render(system(handlers()))

    await waitFor(() => expect(drawing()).not.toBeNull())
    const first = drawing()

    rerender(system(handlers()))
    await new Promise(done => setTimeout(done, 50))
    expect(drawing()).toBe(first)
  })

  it('calls the newest handlers', async () => {
    const old = handlers()
    const { rerender } = render(system(old))

    await waitFor(() => expect(drawing()).not.toBeNull())
    const latest = handlers()

    rerender(system(latest))

    const [x, y] = await planetAt(0)

    fireEvent.click(drawing()!, { clientX: x, clientY: y })
    expect(latest.onOpen).toHaveBeenCalledWith('about')
    expect(old.onOpen).not.toHaveBeenCalled()
  })
})

describe('pointing at a planet', () => {
  it('follows Saturn across its ring, down to its label', async () => {
    const seen = handlers()

    render(system(seen))
    await waitFor(() => expect(drawing()).not.toBeNull())
    const [x, y] = await planetAt(5)

    // Between the ring and the label, which starts 27px below the centre. Asked
    // at once, before Saturn can drift under the pointer by itself.
    fireEvent.pointerMove(drawing()!, {
      clientX: x,
      clientY: y + 31,
      pointerType: 'mouse'
    })
    await waitFor(() => expect(seen.onHover).toHaveBeenCalledWith(5), {
      timeout: 200
    })
  })
})

describe('a system that fills the screen behind other things', () => {
  it('centres itself in the space they leave free', async () => {
    const seen = handlers()
    const space = document.createElement('div')

    // 800 by 600, with 100 taken above and 300 below.
    space.getBoundingClientRect = () => new DOMRect(0, 100, 800, 200)
    render(
      <div>
        <SolarSystem scene={false} section={null} preview={null} space={{ current: space }} {...seen} />
      </div>
    )
    await waitFor(() => expect(drawing()).not.toBeNull())
    await planetAt(0)
    fireEvent.click(drawing()!, { clientX: 400, clientY: 200 })
    expect(seen.onPlay).toHaveBeenCalledOnce() // the Sun is there

    // And its outermost planet stays inside.
    const [, y] = await planetAt(5)

    expect(y).toBeGreaterThan(100)
    expect(y).toBeLessThan(300)
  })
})

describe('the Sun', () => {
  // The CSS system puts it in the middle of the 800 by 600 mount.
  const sun = { clientX: 400, clientY: 300 }

  it('can be pointed at and pressed', async () => {
    const seen = handlers()

    render(system(seen))
    await waitFor(() => expect(drawing()).not.toBeNull())
    await planetAt(0)
    fireEvent.pointerMove(drawing()!, { ...sun, pointerType: 'mouse' })
    await waitFor(() => expect(seen.onHover).toHaveBeenLastCalledWith(SUN))
    fireEvent.click(drawing()!, sun)
    expect(seen.onPlay).toHaveBeenCalledOnce()
    expect(seen.onOpen).not.toHaveBeenCalled()
  })

  it('is out of reach while a section is open', async () => {
    const seen = handlers()

    render(
      <div>
        <SolarSystem scene={false} section='work' preview={null} {...seen} />
      </div>
    )
    await waitFor(() => expect(drawing()).not.toBeNull())
    await planetAt(0)
    fireEvent.click(drawing()!, sun)
    expect(seen.onPlay).not.toHaveBeenCalled()
  })
})

describe('labels over the system', () => {
  /** Renders with one label per planet, each at a place of its own. */
  const withLabels = async () => {
    const seen = handlers()
    const labels = PLANETS.map(() => document.createElement('button'))

    labels.forEach((label, i) => put(label, i * 20))
    const ref = { current: labels }

    const { container } = render(
      <div>
        <SolarSystem scene={false} labels={ref} section={null} preview={null} {...seen} />
      </div>
    )

    container.firstElementChild!.append(...labels)
    await waitFor(() => expect(drawing()).not.toBeNull())

    return { seen, labels }
  }

  const put = (label: HTMLElement, x: number) => {
    label.getBoundingClientRect = () => new DOMRect(x, 0, 10, 10)
  }

  const pointAt = (target: Element, clientX: number, clientY: number) =>
    fireEvent.pointerMove(target, { clientX, clientY, pointerType: 'mouse' })

  it('answer the pointer beside another planet, but not on it', async () => {
    const { seen, labels } = await withLabels()
    const [x, y] = await planetAt(1) // 10px in radius, easy to hit up to 24px
    const pressed = vi.fn()

    labels[0].addEventListener('click', pressed)

    pointAt(drawing()!, x, y)
    await waitFor(() => expect(seen.onHover).toHaveBeenLastCalledWith(1))
    await expect(userEvent.click(labels[0])).rejects.toThrow(/pointer-events/)

    pointAt(drawing()!, x, y + 18)
    await waitFor(() => userEvent.click(labels[0]))
    expect(pressed).toHaveBeenCalled()
  })

  it('stop previewing once they have moved from under the pointer', async () => {
    const { seen, labels } = await withLabels()

    pointAt(labels[2], 45, 5)
    await waitFor(() => expect(seen.onHover).toHaveBeenLastCalledWith(2))
    put(labels[2], 700)
    await waitFor(() => expect(seen.onHover).toHaveBeenLastCalledWith(null))
  })
})

describe('when the browser takes WebGL away', () => {
  afterEach(() => vi.useRealTimers())

  /** Stands in for the scene; returns the ways it can go wrong. */
  const scenes = () => {
    const losses: (() => void)[] = []

    vi.mocked(createSolarScene).mockReset()
    vi.mocked(createSolarScene).mockImplementation(({ mount, onLost }) => {
      const canvas = document.createElement('canvas')

      mount.append(canvas)
      losses.push(onLost)

      return {
        fly: vi.fn(),
        highlight: vi.fn(),
        dispose: () => canvas.remove()
      }
    })

    return losses
  }

  const flat = () => document.querySelector('.flat')
  const canvas = () => document.querySelector('.system canvas')

  it('draws the scene again at once, never the plain planets', async () => {
    const losses = scenes()

    render(system(handlers(), true))
    await waitFor(() => expect(losses).toHaveLength(1))
    act(() => losses[0]())
    expect(flat()).toBeNull()
    await waitFor(() => expect(losses).toHaveLength(2))
    expect(canvas()).not.toBeNull()
    expect(flat()).toBeNull()
  })

  it('settles for the plain planets when WebGL keeps failing', async () => {
    const losses = scenes()

    render(system(handlers(), true))

    for (let i = 0; i < 4; i++) {
      await waitFor(() => expect(losses).toHaveLength(i + 1))
      act(() => losses[i]())
    }

    await waitFor(() => expect(flat()).not.toBeNull())
    expect(canvas()).toBeNull()
  })

  it('forgives losses that are far apart', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const losses = scenes()

    render(system(handlers(), true))

    for (let i = 0; i < 6; i++) {
      await waitFor(() => expect(losses).toHaveLength(i + 1))
      await act(() => vi.advanceTimersByTimeAsync(60_000))
      act(() => losses[i]())
    }

    await waitFor(() => expect(losses).toHaveLength(7))
    expect(flat()).toBeNull()
  })
})
