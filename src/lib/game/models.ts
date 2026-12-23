import * as THREE from 'three'

import type { MeteorKind } from './engine'
import type { AlienKind, Level } from './levels'

/**
 * Everything that flies, built from simple shapes. The camera looks straight
 * down on the field: y is ahead, z comes towards the player.
 */
const metal = (color: number, emissive = 0x000000) =>
  new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.42, metalness: 0.55, flatShading: true })

const lit = (color: THREE.ColorRepresentation) => new THREE.MeshBasicMaterial({ color })

/** A flat outline, mirrored left to right, with a little thickness. */
function plate(points: [number, number][], depth: number) {
  const mirrored = [...points, ...points.map(([x, y]): [number, number] => [-x, y]).reverse()]
  const shape = new THREE.Shape(mirrored.map(([x, y]) => new THREE.Vector2(x, y)))

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.04,
    bevelSegments: 1
  })
}

const at = <T extends THREE.Object3D>(object: T, x: number, y: number, z = 0) => {
  object.position.set(x, y, z)

  return object
}

const METEOR_COLOURS: Record<MeteorKind, number> = { small: 0xffe9d2, medium: 0xf5d3b0, large: 0xe0b48c }

/** Four boulders, each a dented ball. */
export function createRocks() {
  return [1, 2, 3, 4].map(n => {
    const geometry = new THREE.IcosahedronGeometry(1, 3)
    const { position } = geometry.attributes
    const v = new THREE.Vector3()

    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
      const wide = Math.sin(v.x * 2.1 + n * 1.7) * Math.cos(v.y * 2.4 - n) * Math.sin(v.z * 1.9 + n * 0.6)
      const fine = Math.sin(v.x * 6.3 + n) * Math.sin(v.y * 5.7 + n * 2) * Math.sin(v.z * 6.1)

      v.multiplyScalar(1 + wide * 0.32 + fine * 0.09)
      position.setXYZ(i, v.x, v.y, v.z)
    }

    geometry.computeVertexNormals()

    return geometry
  })
}

export const createMeteorMaterial = (kind: MeteorKind, map: THREE.Texture) =>
  new THREE.MeshStandardMaterial({ map, color: METEOR_COLOURS[kind], roughness: 0.95, flatShading: true })

/** Aliens share one look: dark hulls, bright where it hurts. */
export function createAlien(kind: AlienKind) {
  const alien = new THREE.Group()

  if (kind === 'drifter') {
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.85, 0.3, 12), metal(0x3d5a50, 0x04120c))
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.06, 6, 24), lit(0x5dffb0))
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), lit(0xb8ffe0))

    hull.rotation.x = Math.PI / 2
    alien.add(hull, rim, at(dome, 0, 0, 0.18))
  } else if (kind === 'diver') {
    const blade = new THREE.Mesh(
      plate(
        [
          [0, -0.95],
          [0.18, -0.2],
          [0.7, 0.55],
          [0.2, 0.32],
          [0, 0.45]
        ],
        0.14
      ),
      metal(0x6b2a33, 0x1c0306)
    )

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), lit(0xff5d5d))

    alien.add(at(blade, 0, 0, -0.07), at(eye, 0, -0.05, 0.16))
  } else {
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 0.4, 6), metal(0x4a3d6b, 0x0c0618))
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), lit(0xc79bff))
    const gun = new THREE.CylinderGeometry(0.1, 0.13, 0.9, 6)
    const steel = metal(0x2a2540)

    hull.rotation.x = Math.PI / 2
    alien.add(
      hull,
      at(core, 0, 0, 0.3),
      at(new THREE.Mesh(gun, steel), -0.75, -0.2),
      at(new THREE.Mesh(gun, steel), 0.75, -0.2)
    )
  }

  return alien
}

/** Each boss adds to the one before it: more pods, then rings, then horns. */
export function createBoss(number: number, { accent }: Level, radius: number) {
  const group = new THREE.Group()
  const spinning = new THREE.Group()
  const hull = metal(new THREE.Color(0x343a52).lerp(new THREE.Color(accent), 0.12).getHex(), 0x05060a)
  const plating = metal(0x1b1e2a, 0x030408)
  const glow = lit(accent)

  const profile = [
    [0, -0.3],
    [0.55, -0.26],
    [1, -0.05],
    [1, 0.05],
    [0.62, 0.2],
    [0.4, 0.34],
    [0, 0.4]
  ].map(([x, y]) => new THREE.Vector2(x, y))

  const disc = new THREE.Mesh(new THREE.LatheGeometry(profile, 8 + number * 4), hull)
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.07, 6, 32), plating)

  // A gun turret in the middle, which turns to follow the ship.
  const turret = new THREE.Group()
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.2, 8), plating)
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.12, 8), hull)
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.03), glow)
  const barrel = new THREE.CylinderGeometry(0.035, 0.05, 0.5, 10)

  mount.rotation.x = cap.rotation.x = Math.PI / 2
  turret.add(mount, at(cap, 0, 0, 0.14), at(slit, 0, -0.08, 0.21))
  ;[-0.1, 0.1].forEach(x => turret.add(at(new THREE.Mesh(barrel, plating), x, -0.42, 0.08)))

  disc.rotation.x = Math.PI / 2
  spinning.add(disc)

  const lamps: THREE.Object3D[] = []
  const pods = number + 3
  const pod = new THREE.SphereGeometry(0.1, 10, 8)

  for (let i = 0; i < pods; i++) {
    const turn = (i / pods) * Math.PI * 2

    const lamp = at(new THREE.Mesh(pod, glow), Math.cos(turn) * 0.86, Math.sin(turn) * 0.86, 0.1)

    lamps.push(lamp)
    spinning.add(lamp)
  }

  if (number === 2 || number === 5) {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.035, 6, 48), glow)

    halo.rotation.x = 0.35
    group.add(halo)
  }

  if (number >= 3) {
    const arm = new THREE.BoxGeometry(0.16, 0.62, 0.14)

    for (let i = 0; i < number; i++) {
      const turn = (i / number) * Math.PI * 2
      const piece = at(new THREE.Mesh(arm, plating), Math.cos(turn) * 1.02, Math.sin(turn) * 1.02)

      piece.rotation.z = turn - Math.PI / 2
      spinning.add(piece)
    }
  }

  if (number >= 4) {
    const horn = new THREE.ConeGeometry(0.16, 0.8, 6)

    ;[-0.5, 0.5].forEach(x => {
      const piece = at(new THREE.Mesh(horn, hull), x, -0.95, 0.05)

      piece.rotation.z = Math.PI + x * 0.5
      group.add(piece)
    })
  }

  group.add(spinning, at(collar, 0, 0, 0.24), at(turret, 0, 0, 0.42))
  group.scale.setScalar(radius)

  return { object: group, spinning, turret, lamps }
}
