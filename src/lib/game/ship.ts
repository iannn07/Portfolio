import * as THREE from 'three'

/**
 * The visitor's ship: a twin-engined starfighter, seen from above. Its parts are
 * lofted, that is, skinned over a row of cross-sections, as real airframes are.
 * The nose points to +y and the top faces the camera at +z.
 * Whoever changes its outline must change HULL in `engine.ts` too.
 */
const NOZZLE = { x: 0.33, y: -1.12 }
const PAINTED = { x: 1.5, y: 1.55 } // the livery covers this far from the centre

interface Section {
  at: number // along the part
  half: number // half its width there
  up: number
  down: number
  side?: number // shifts of the centre line
  rise?: number
}

/** The livery is painted from above, so every part takes its colour from there. */
function paintFromAbove(geometry: THREE.BufferGeometry) {
  const { position } = geometry.attributes
  const uv = new Float32Array(position.count * 2)

  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = position.getX(i) / PAINTED.x / 2 + 0.5
    uv[i * 2 + 1] = position.getY(i) / PAINTED.y / 2 + 0.5
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geometry.computeVertexNormals()

  return geometry
}

function skin(rings: THREE.Vector3[][]) {
  const around = rings[0].length
  const points = rings.flat().flatMap(p => [p.x, p.y, p.z])
  const faces: number[] = []

  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < around; i++) {
      const a = r * around + i
      const b = r * around + ((i + 1) % around)

      faces.push(a, b, a + around, b, b + around, a + around)
    }
  }

  // Close both ends.
  ;[0, rings.length - 1].forEach(r => {
    const middle = points.length / 3
    const centre = rings[r].reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(around)

    points.push(centre.x, centre.y, centre.z)

    for (let i = 0; i < around; i++) {
      const a = r * around + i
      const b = r * around + ((i + 1) % around)

      faces.push(...(r === 0 ? [middle, b, a] : [middle, a, b]))
    }
  })

  const geometry = new THREE.BufferGeometry()

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setIndex(faces)

  return geometry
}

/** A body along y: fuselage, engine pod or canopy. Boxier as `square` grows. */
function body(sections: Section[], square = 2.3, around = 28) {
  const curve = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / square)

  return paintFromAbove(
    skin(
      sections.map(({ at, half, up, down, side = 0, rise = 0 }) =>
        Array.from({ length: around }, (_, i) => {
          const t = (i / around) * Math.PI * 2
          const z = curve(Math.sin(t))

          return new THREE.Vector3(side - curve(Math.cos(t)) * half, at, rise + z * (z > 0 ? up : down))
        })
      )
    )
  )
}

interface Rib {
  x: number
  front: number
  back: number
  thick: number
  rise?: number
}

/** A wing across x, with a rounded leading edge and a sharp trailing one. */
function wing(ribs: Rib[], mirrored: boolean) {
  const half = 9

  const rings = ribs.map(({ x, front, back, thick, rise = 0 }) =>
    Array.from({ length: half * 2 }, (_, i) => {
      const top = i < half
      const t = top ? i / half : 1 - (i - half) / half
      const depth = thick * (1.48 * Math.sqrt(t) - 0.63 * t - 1.76 * t ** 2 + 1.42 * t ** 3 - 0.51 * t ** 4) * 2

      return new THREE.Vector3(mirrored ? -x : x, front + (back - front) * t, rise + (top ? depth : -depth * 0.5))
    })
  )

  return paintFromAbove(skin(mirrored ? rings.reverse() : rings))
}

function paintLivery() {
  const size = 1024
  const canvas = document.createElement('canvas')

  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const X = (x: number) => (x / PAINTED.x / 2 + 0.5) * size
  const Y = (y: number) => (0.5 - y / PAINTED.y / 2) * size

  const shape = (color: string, points: [number, number][]) => {
    ;[1, -1].forEach(side => {
      ctx.fillStyle = color
      ctx.beginPath()
      points.forEach(([x, y]) => ctx.lineTo(X(x * side), Y(y)))
      ctx.fill()
    })
  }

  ctx.fillStyle = '#717a8a'
  ctx.fillRect(0, 0, size, size)

  // Plates of slightly different greys, as if replaced over the years.
  for (let row = 0; row < 22; row++) {
    for (let column = 0; column < 11; column++) {
      const grey = 88 + ((row * 37 + column * 91) % 53)
      const w = size / 22
      const h = size / 22

      ctx.fillStyle = `rgb(${grey - 6} ${grey} ${grey + 10} / .55)`
      ctx.fillRect(size / 2 + column * w, row * h, w, h)
      ctx.fillRect(size / 2 - (column + 1) * w, row * h, w, h)
    }
  }

  // Dark spine, nose and leading edges.
  shape('#171b24', [
    [0, 1.5],
    [0.09, 1.02],
    [0.05, 0.55],
    [0.07, -0.2],
    [0.06, -1.2],
    [0, -1.2]
  ])
  shape('#232936', [
    [0.3, 0.3],
    [1.4, -0.62],
    [1.4, -0.72],
    [0.3, 0.16]
  ])

  // Gold bands on the wings.
  shape('#c07f14', [
    [0.82, -0.16],
    [0.95, -0.27],
    [0.95, -0.95],
    [0.82, -0.95]
  ])
  shape('#c07f14', [
    [1, -0.31],
    [1.04, -0.34],
    [1.04, -0.95],
    [1, -0.95]
  ])
  shape('#9c2a1f', [
    [1.24, -0.4],
    [1.45, -0.6],
    [1.45, -1],
    [1.24, -1]
  ])

  // Panel lines, with a lighter edge below each.
  const lines: [number, number, number, number][] = [
    [0.45, 0.12, 0.45, -0.9],
    [0.62, 0, 0.62, -0.9],
    [1.12, -0.35, 1.12, -0.9],
    [0.4, -0.35, 1.2, -0.55],
    [0.4, -0.62, 1.35, -0.72],
    [0, 0.8, 0.2, 0.8],
    [0, 0.42, 0.3, 0.42],
    [0, -0.32, 0.5, -0.32],
    [0, -0.72, 0.5, -0.72],
    [0.13, 0.7, 0.17, -1]
  ]

  ;[
    ['rgb(255 255 255 / .28)', 2],
    ['rgb(12 14 20 / .9)', 0]
  ].forEach(([color, shift]) => {
    ctx.strokeStyle = color as string
    ctx.lineWidth = 2.5
    lines.forEach(([x1, y1, x2, y2]) =>
      [1, -1].forEach(side => {
        ctx.beginPath()
        ctx.moveTo(X(x1 * side), Y(y1) + (shift as number))
        ctx.lineTo(X(x2 * side), Y(y2) + (shift as number))
        ctx.stroke()
      })
    )
  })

  // Heat from the engines.
  const scorch = ctx.createLinearGradient(0, Y(-0.72), 0, Y(-1.15))

  scorch.addColorStop(0, 'rgb(20 16 18 / 0)')
  scorch.addColorStop(1, 'rgb(20 16 18 / .85)')
  ctx.fillStyle = scorch
  ctx.fillRect(X(-0.52), Y(-0.72), X(0.52) - X(-0.52), Y(-1.3) - Y(-0.72))

  const texture = new THREE.CanvasTexture(canvas)

  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4

  return texture
}

export function createShip() {
  const ship = new THREE.Group()
  const livery = paintLivery()
  const painted = new THREE.MeshStandardMaterial({ map: livery, roughness: 0.4, metalness: 0.5 })
  const steel = new THREE.MeshStandardMaterial({ color: 0x3b404c, roughness: 0.3, metalness: 0.9 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.6, metalness: 0.4 })
  const hot = new THREE.MeshBasicMaterial({ color: 0xbfe6ff })

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0a2033,
    emissive: 0x0b2c47,
    roughness: 0.06,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.04
  })

  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material)

    mesh.position.set(x, y, z)
    ship.add(mesh)

    return mesh
  }

  add(
    body([
      { at: 1.5, half: 0.012, up: 0.012, down: 0.012, rise: -0.05 },
      { at: 1.34, half: 0.05, up: 0.035, down: 0.035, rise: -0.045 },
      { at: 1.05, half: 0.1, up: 0.075, down: 0.06, rise: -0.03 },
      { at: 0.7, half: 0.15, up: 0.12, down: 0.09 },
      { at: 0.3, half: 0.2, up: 0.16, down: 0.12 },
      { at: -0.15, half: 0.24, up: 0.17, down: 0.13 },
      { at: -0.6, half: 0.22, up: 0.15, down: 0.12 },
      { at: -0.95, half: 0.15, up: 0.1, down: 0.08 },
      { at: -1.08, half: 0.08, up: 0.05, down: 0.04 }
    ]),
    painted
  )

  add(
    body(
      [
        { at: 0.82, half: 0.02, up: 0.015, down: 0.01, rise: 0.1 },
        { at: 0.68, half: 0.075, up: 0.075, down: 0.02, rise: 0.1 },
        { at: 0.46, half: 0.105, up: 0.13, down: 0.02, rise: 0.11 },
        { at: 0.2, half: 0.1, up: 0.12, down: 0.02, rise: 0.13 },
        { at: -0.02, half: 0.06, up: 0.065, down: 0.02, rise: 0.14 },
        { at: -0.16, half: 0.015, up: 0.02, down: 0.01, rise: 0.15 }
      ],
      2
    ),
    glass
  )
  ;[false, true].forEach(mirrored => {
    const side = mirrored ? -1 : 1

    // Main wing, swept back and drooping slightly at the tip.
    add(
      wing(
        [
          { x: 0.12, front: 0.42, back: -0.86, thick: 0.05 },
          { x: 0.42, front: 0.14, back: -0.86, thick: 0.045 },
          { x: 0.9, front: -0.28, back: -0.82, thick: 0.03, rise: -0.02 },
          { x: 1.3, front: -0.62, back: -0.92, thick: 0.016, rise: -0.06 },
          { x: 1.36, front: -0.74, back: -0.94, thick: 0.006, rise: -0.065 }
        ],
        mirrored
      ),
      painted
    )

    // Small wings beside the cockpit.
    add(
      wing(
        [
          { x: 0.1, front: 0.78, back: 0.5, thick: 0.02, rise: 0.02 },
          { x: 0.42, front: 0.52, back: 0.42, thick: 0.008, rise: 0.05 }
        ],
        mirrored
      ),
      painted
    )

    const pod = { side: side * NOZZLE.x, rise: 0.03 }

    add(
      body(
        [
          { at: 0.16, half: 0.115, up: 0.1, down: 0.1, ...pod },
          { at: 0.02, half: 0.145, up: 0.13, down: 0.12, ...pod },
          { at: -0.45, half: 0.155, up: 0.15, down: 0.13, ...pod },
          { at: -0.85, half: 0.135, up: 0.13, down: 0.12, ...pod },
          { at: -1.0, half: 0.115, up: 0.11, down: 0.11, ...pod }
        ],
        2.6
      ),
      painted
    )

    // Intake, nozzle, and the fire inside it.
    const intake = add(new THREE.CylinderGeometry(0.088, 0.1, 0.05, 20), dark, pod.side, 0.17, pod.rise)

    intake.scale.z = 0.9
    add(
      new THREE.LatheGeometry(
        [
          [0.1, 0.1],
          [0.118, 0.02],
          [0.095, -0.12],
          [0.08, -0.12],
          [0.09, 0]
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        24
      ),
      steel,
      pod.side,
      -1.02,
      pod.rise
    )
    add(new THREE.CylinderGeometry(0.078, 0.078, 0.02, 20), hot, pod.side, -1.08, pod.rise)

    // Tail fin, leaning outwards.
    const fin = add(
      wing(
        [
          { x: 0, front: -0.42, back: -0.98, thick: 0.02 },
          { x: 0.36, front: -0.8, back: -1.08, thick: 0.008 }
        ],
        mirrored
      ),
      painted,
      pod.side + side * 0.04,
      0,
      0.14
    )

    fin.rotation.y = -side * 0.95
  })

  // One more pair of guns for each firepower level after the first.
  const barrel = new THREE.CylinderGeometry(0.018, 0.024, 0.5, 10)
  const housing = new THREE.CapsuleGeometry(0.04, 0.2, 4, 10)

  const guns = [
    [0.56, 0.05],
    [0.74, -0.1],
    [1.06, -0.4],
    [1.22, -0.55]
  ].map(([x, y]) => {
    const pair = new THREE.Group()

    ;[-x, x].forEach(at => {
      const tube = new THREE.Mesh(barrel, steel)
      const base = new THREE.Mesh(housing, dark)

      tube.position.set(at, y + 0.2, -0.02)
      base.position.set(at, y - 0.08, -0.01)
      pair.add(tube, base)
    })
    ship.add(pair)

    return pair
  })

  return {
    object: ship,
    nozzles: [-1, 1].map(side => ({ x: side * NOZZLE.x, y: NOZZLE.y })), // × scale
    arm(firepower: number) {
      guns.forEach((pair, i) => {
        pair.visible = i < firepower - 1
      })
    }
  }
}
