import { PLANETS, type SectionId } from '@/constants/solarSystem'

/** What the page asks of a solar system, whichever way it is drawn. */
export interface SolarSystemView {
  dispose: () => void

  /** Fly to a section's planet, or home with null. Interrupts a flight. */
  fly: (id: SectionId | null) => void

  /** Point out the planet being previewed, or the SUN. */
  highlight: (index: number | null) => void
}

export interface SolarSystemOptions {
  mount: HTMLElement

  /** One per planet, kept under its planet. Empty when the page has none. */
  labels: HTMLElement[]
  onOpen: (id: SectionId) => void
  onHover: (index: number | null) => void

  /** The Sun was pressed: it hides a game. */
  onPlay: () => void

  /** Kept under the Sun. */
  sunLabel?: HTMLElement | null

  /** The part of the mount that nothing covers. All of it, when left out. */
  space?: HTMLElement | null
}

/** Stands for the Sun wherever a planet's index is expected. */
export const SUN = -1

/** Where a planet is drawn, in pixels from the mount's top left. */
export interface Spot {
  x: number
  y: number
  radius: number
}

type Point = Pick<Spot, 'x' | 'y'>

const NEAR = 120 // orbits slow down this close to the pointer
const PACE = { free: 0.5, near: 0.2 } // × each planet's own speed
const MIN_REACH = 24 // small planets stay easy to hit
const LABEL_GAP = 8
const LABEL_PACE = 21 // how fast labels catch up, per second
const RING_DROP = 1.7 // how far Saturn's ring hangs below it, × radius

/**
 * Where each planet is on its orbit. Kept here so that a rebuilt system, or the
 * fallback, carries on from the same place instead of starting over.
 */
export const orbitAngles = PLANETS.map(p => p.initialAngle)

export function isStill() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** How much of the gap to close this frame, whatever the frame rate. */
export function easing(pace: number, dt: number) {
  return 1 - Math.exp(-pace * dt)
}

/** Where the free space is, in pixels from the mount's top left. */
export function spaceIn({ mount, space }: SolarSystemOptions) {
  if (!space) return { left: 0, top: 0, width: mount.clientWidth, height: mount.clientHeight }
  const from = mount.getBoundingClientRect()
  const { left, top, width, height } = space.getBoundingClientRect()

  return { left: left - from.left, top: top - from.top, width, height }
}

/** Calls back each frame, but only while the element can be seen. */
export function runWhileVisible(element: HTMLElement, frame: (dt: number, now: number) => void) {
  let raf = 0
  let last = 0
  let onScreen = true

  const tick = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0

    last = now
    raf = requestAnimationFrame(tick)
    frame(dt, now)
  }

  const update = () => {
    cancelAnimationFrame(raf)
    last = 0
    if (onScreen && !document.hidden) raf = requestAnimationFrame(tick)
  }

  const observer = new IntersectionObserver(entries => {
    // Several changes can arrive together, oldest first: only the last counts.
    onScreen = entries[entries.length - 1].isIntersecting
    update()
  })

  observer.observe(element)
  document.addEventListener('visibilitychange', update)
  update()

  return () => {
    cancelAnimationFrame(raf)
    observer.disconnect()
    document.removeEventListener('visibilitychange', update)
  }
}

/**
 * Decides which planet the visitor is pointing at. Listens on the mount's
 * parent, because the labels lie over the mount and would hide the pointer.
 */
export function trackPointer({ mount, labels, onOpen, onHover, onPlay }: SolarSystemOptions, spots: Spot[], sun: Spot) {
  const area = mount.parentElement!
  let pointer: Point | null = null
  let overLabel: number | null = null
  let hovered: number | null = null
  let onPlanet = false // on a disc, not merely beside one

  const locate = (e: MouseEvent): Point => {
    const box = mount.getBoundingClientRect()

    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }

  const distance = (spot: Spot, p: Point) => Math.hypot(p.x - spot.x, p.y - spot.y)

  const planetAt = (p: Point, reach: (spot: Spot, i: number) => number) => {
    let best: number | null = null
    let closest = Infinity

    spots.forEach((spot, i) => {
      const d = distance(spot, p)

      if (spot.radius && d < reach(spot, i) && d < closest) {
        best = i
        closest = d
      }
    })

    return best
  }

  const onDisc = (spot: Spot) => spot.radius
  const sunAt = (p: Point) => (distance(sun, p) < sun.radius ? SUN : null)

  // As far as the label, so that moving down to it never drops the preview.
  const aroundIt = (spot: Spot, i: number) => Math.max(hangOf(i, spot.radius) + LABEL_GAP + 6, MIN_REACH)

  /** Labels follow their planets, so one can leave a resting pointer behind. */
  const isOver = (label: HTMLElement, p: Point) => {
    const box = label.getBoundingClientRect()
    const from = mount.getBoundingClientRect()
    const x = p.x + from.left
    const y = p.y + from.top

    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
  }

  const pointedAt = () => {
    if (!pointer) return null
    if (overLabel !== null && !isOver(labels[overLabel], pointer)) overLabel = null

    // Reading a preview keeps it, whatever planet lies beneath.
    if (overLabel !== null && overLabel === hovered) return hovered

    return planetAt(pointer, onDisc) ?? overLabel ?? sunAt(pointer) ?? planetAt(pointer, aroundIt)
  }

  const onMove = (e: PointerEvent) => {
    const target = e.target as Element
    const label = labels.findIndex(l => l.contains(target))
    const inside = label >= 0 || mount.contains(target)

    pointer = inside && e.pointerType !== 'touch' ? locate(e) : null
    overLabel = label >= 0 ? label : null
  }

  const onLeave = () => {
    pointer = null
  }

  const onClick = (e: MouseEvent) => {
    const at = locate(e)
    const index = planetAt(at, onDisc) ?? sunAt(at) ?? planetAt(at, aroundIt)

    if (index === SUN) onPlay()
    else if (index !== null) onOpen(PLANETS[index].id)
  }

  area.addEventListener('pointermove', onMove)
  area.addEventListener('pointerleave', onLeave)
  mount.addEventListener('click', onClick)

  return {
    /** Planets move under a resting pointer, so this runs every frame. */
    update() {
      const index = pointedAt()
      const disc = pointer ? planetAt(pointer, onDisc) : null
      const wasOnPlanet = onPlanet

      onPlanet = index !== null && index === disc
      if (index === hovered && onPlanet === wasOnPlanet) return

      // Another planet's label must not take this planet's click. Beside the
      // planet it may: there, the label is what the visitor sees.
      labels.forEach((label, i) => {
        label.style.pointerEvents = onPlanet && index !== i ? 'none' : ''
      })
      if (index === hovered) return
      hovered = index
      mount.style.cursor = index === null ? '' : 'pointer'
      onHover(index)
    },
    isNear() {
      const p = pointer

      return !!p && spots.some(spot => distance(spot, p) < NEAR)
    },
    dispose() {
      area.removeEventListener('pointermove', onMove)
      area.removeEventListener('pointerleave', onLeave)
      mount.removeEventListener('click', onClick)
      mount.style.cursor = ''
      labels.forEach(label => {
        label.style.pointerEvents = ''
      })
    }
  }
}

/** Orbits slow as the pointer comes near; they never stop. */
export function createOrbitPace() {
  let pace: number = PACE.free

  return (near: boolean, dt: number) => {
    pace += ((near ? PACE.near : PACE.free) - pace) * easing(5, dt)

    return pace
  }
}

/** Keeps each label under its planet, inside the frame, and off the others. */
export function createLabelLayer(labels: HTMLElement[]) {
  const shown: Point[] = []
  const resting: number[] = [] // widths without a teaser

  return (spots: Spot[], width: number, height: number, dt: number) => {
    const boxes = labels.map((label, i) => {
      const { x, y, radius } = spots[i]
      const full = label.offsetWidth

      if (!label.childElementCount) resting[i] = full

      // An open preview lies over its neighbours instead of dodging them, or it
      // would jump out from under the pointer.
      const w = resting[i] ?? full
      const h = label.offsetHeight

      return {
        i,
        w,
        h,
        x: clamp(x, full / 2 + LABEL_GAP, width - full / 2 - LABEL_GAP),
        y: clamp(y + hangOf(i, radius) + LABEL_GAP, LABEL_GAP, height - h - LABEL_GAP)
      }
    })

    // Off Saturn's ring first, then off each other: the lower label gives way.
    boxes.forEach(box => {
      spots.forEach((spot, i) => {
        const { ring } = PLANETS[i]

        if (!ring || i === box.i) return
        const hang = hangOf(i, spot.radius)
        const reach = spot.radius * ring.outer + box.w / 2
        const beside = Math.abs(box.x - spot.x) < reach
        const level = box.y < spot.y + hang && box.y + box.h > spot.y - hang

        if (beside && level) box.y = spot.y + hang + LABEL_GAP
      })
    })

    for (let pass = 0; pass < 2; pass++) {
      boxes.sort((a, b) => a.y - b.y)
      boxes.forEach((upper, at) =>
        boxes.slice(at + 1).forEach(lower => {
          const beside = Math.abs(upper.x - lower.x) < (upper.w + lower.w) / 2

          if (beside && lower.y - upper.y < upper.h) lower.y = upper.y + upper.h
        })
      )
    }

    const follow = easing(LABEL_PACE, dt)

    boxes.forEach(({ i, x, y }) => {
      const at = (shown[i] ??= { x, y })

      at.x += (x - at.x) * follow
      at.y += (y - at.y) * follow
      labels[i].style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translateX(-50%)`
    })
  }
}

export function placeSunLabel(label: HTMLElement | null | undefined, { x, y, radius }: Spot) {
  if (label)
    label.style.transform = `translate(${x.toFixed(1)}px, ${(y + radius + LABEL_GAP).toFixed(1)}px) translateX(-50%)`
}

/** How far a planet hangs below its centre, Saturn's ring included. */
function hangOf(index: number, radius: number) {
  return PLANETS[index].ring ? radius * RING_DROP : radius
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}
