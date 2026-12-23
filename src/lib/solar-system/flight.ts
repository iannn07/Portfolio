import * as THREE from 'three'

const CLEARANCE = 3.4 // keeps the Sun, and the heart of its glow, at a distance
const UP = new THREE.Vector3(0, 1, 0)

/**
 * The camera's path between two places: a straight line, lifted over the Sun
 * when the line would pass too close to it.
 */
export function planFlight(from: THREE.Vector3, to: THREE.Vector3) {
  const start = from.clone()
  const end = to.clone()
  const line = new THREE.Line3(start, end)
  const nearest = line.closestPointToPoint(
    new THREE.Vector3(),
    true,
    new THREE.Vector3(),
  )
  const tooClose = nearest.length() < CLEARANCE
  const arc = UP.clone().multiplyScalar(tooClose ? CLEARANCE : 0)

  return (t: number, out: THREE.Vector3) =>
    out.lerpVectors(start, end, t).addScaledVector(arc, Math.sin(Math.PI * t))
}
