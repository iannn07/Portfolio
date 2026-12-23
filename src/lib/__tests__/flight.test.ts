import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { PLANETS } from '@/constants/solarSystem'
import { planFlight } from '../solar-system/flight'

const HOME = new THREE.Vector3(0, 16, 18)
const TURNS = Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2)
const SUN_RADIUS = 0.75

// Every place the camera can stop at: beside each planet, all round its orbit.
const stops = PLANETS.flatMap(({ orbitRadius, size }) =>
  TURNS.map((turn) => {
    const planet = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn))
    const aside = planet
      .clone()
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), -1.25)
      .multiplyScalar(size * 5.6 + 1.6)
    const stop = planet.multiplyScalar(orbitRadius).add(aside)
    return stop.setY(size * 1.6 + 0.5)
  }),
)

const closestToSun = (from: THREE.Vector3, to: THREE.Vector3) => {
  const path = planFlight(from, to)
  const at = new THREE.Vector3()
  let closest = Infinity
  for (let t = 0; t <= 1.0001; t += 0.01)
    closest = Math.min(closest, path(Math.min(t, 1), at).length())
  return closest
}

describe('camera flights', () => {
  it('start and end exactly where they should', () => {
    const path = planFlight(HOME, stops[7])
    expect(path(0, new THREE.Vector3()).distanceTo(HOME)).toBeCloseTo(0)
    expect(path(1, new THREE.Vector3()).distanceTo(stops[7])).toBeCloseTo(0)
  })

  it('never pass through the Sun on the way from home or back', () => {
    const closest = Math.min(
      ...stops.flatMap((s) => [closestToSun(HOME, s), closestToSun(s, HOME)]),
    )
    expect(closest).toBeGreaterThan(SUN_RADIUS * 3)
  })

  it('never pass through the Sun between any two planets', () => {
    let closest = Infinity
    stops.forEach((from, i) => {
      for (let j = i % 5; j < stops.length; j += 5)
        closest = Math.min(closest, closestToSun(from, stops[j]))
    })
    expect(closest).toBeGreaterThan(SUN_RADIUS * 3)
  })
})
