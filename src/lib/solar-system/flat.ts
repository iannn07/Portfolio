import { PLANETS } from '@/constants/solarSystem'
import {
  createLabelLayer,
  createOrbitPace,
  isStill,
  orbitAngles,
  placeSunLabel,
  runWhileVisible,
  spaceIn,
  SUN,
  trackPointer,
  type SolarSystemOptions,
  type SolarSystemView,
  type Spot
} from './view'

const OUTERMOST = PLANETS[PLANETS.length - 1].orbitRadius

/** The solar system in plain CSS, for browsers that cannot run the scene. */
export function createFlatSystem(options: SolarSystemOptions): SolarSystemView {
  const { mount, labels } = options
  const root = document.createElement('div')

  root.className = 'flat'

  const add = (className: string) => {
    const el = document.createElement('div')

    el.className = className
    root.append(el)

    return el
  }

  const sun = add('flat-sun')
  const rings = PLANETS.map(() => add('flat-orbit'))

  const bodies = PLANETS.map(p => {
    const el = add('flat-planet')

    el.style.setProperty('--surface-map', p.gradient)

    // The ring's far half, then its near half.
    if (p.ring) el.append(document.createElement('i'), document.createElement('b'))

    return el
  })

  mount.append(root)

  const angles = orbitAngles
  const spots: Spot[] = PLANETS.map(() => ({ x: 0, y: 0, radius: 0 }))
  const sunSpot: Spot = { x: 0, y: 0, radius: 0 }
  const pointer = trackPointer(options, spots, sunSpot)
  const placeLabels = createLabelLayer(labels)
  const wide = labels.length > 0 // the hero text sits beside the system
  let width = 0
  let height = 0
  let center = { x: 0, y: 0 }
  let orbits: { rx: number; ry: number }[] = []
  let open = -1
  const orbitPace = createOrbitPace()
  let highlighted: number | null = null

  const layout = () => {
    width = mount.clientWidth
    height = mount.clientHeight
    if (!width) return
    const space = spaceIn(options)

    center = wide
      ? { x: width * 0.64, y: height * 0.5 }
      : { x: space.left + space.width / 2, y: space.top + space.height / 2 }
    const reach = wide ? Math.min(width * 0.3, height * 0.6) : Math.min(space.width, space.height) * 0.44

    orbits = PLANETS.map(p => {
      const rx = reach * (0.28 + (0.72 * p.orbitRadius) / OUTERMOST)

      return { rx, ry: wide ? rx * 0.6 : rx }
    })
    sun.style.transform = `translate(${center.x}px, ${center.y}px) translate(-50%, -50%)`
    rings.forEach((ring, i) => {
      const { rx, ry } = orbits[i]

      ring.style.cssText = `left:${center.x}px;top:${center.y}px;width:${rx * 2}px;height:${ry * 2}px`
    })
    bodies.forEach((body, i) => {
      const size = Math.max(10, PLANETS[i].size * (wide ? 40 : 28))

      body.style.width = body.style.height = `${size}px`
      spots[i].radius = size / 2
    })
  }

  const resize = new ResizeObserver(layout)

  resize.observe(mount)
  if (options.space) resize.observe(options.space)
  layout()

  const stop = runWhileVisible(mount, dt => {
    // Out of reach while a section is open.
    Object.assign(sunSpot, center, { radius: width && open < 0 ? 24 : 0 })
    pointer.update()
    if (!width) return // nothing has a place yet, labels included
    placeSunLabel(options.sunLabel, sunSpot)
    const still = isStill()
    const pace = orbitPace(highlighted !== null || pointer.isNear(), dt)

    PLANETS.forEach((p, i) => {
      const held = still || i === open || i === highlighted

      if (!held) angles[i] += p.speed * dt * pace
      const spot = spots[i]

      spot.x = center.x + Math.cos(angles[i]) * orbits[i].rx
      spot.y = center.y + Math.sin(angles[i]) * orbits[i].ry
      bodies[i].style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px) translate(-50%, -50%)`
    })
    placeLabels(spots, width, height, dt)
  })

  return {
    fly(id) {
      open = PLANETS.findIndex(p => p.id === id)
    },
    highlight(index) {
      highlighted = index
      rings.forEach((ring, i) => ring.toggleAttribute('data-lit', i === index))
      sun.toggleAttribute('data-lit', index === SUN)
    },
    dispose() {
      stop()
      resize.disconnect()
      pointer.dispose()
      root.remove()
    }
  }
}
