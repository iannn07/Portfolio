import * as THREE from 'three'

const GLOWS = 2400
const CHUNKS = 90
const RINGS = 14

const glowVertex = /* glsl */ `
  uniform float uScale; // pixels per unit, one unit from the camera
  attribute vec4 aColor;
  attribute float aSize;
  varying vec4 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale / -mv.z;
    vColor = aColor;
  }`

const glowFragment = /* glsl */ `
  varying vec4 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float halo = pow(1.0 - d, 2.2);
    float core = smoothstep(0.35, 0.0, d);
    gl_FragColor = vec4(mix(vColor.rgb, vec3(1.0), core * 0.75), (halo + core * 0.6) * vColor.a);
  }`

const waveVertex = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`

/** A thin bright edge with light trailing off behind it. */
const waveFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uPower;
  varying vec2 vAt;
  void main() {
    float d = length(vAt);
    float edge = smoothstep(1.0, 0.975, d) * smoothstep(0.9, 0.975, d);
    float trail = smoothstep(1.0, 0.95, d) * pow(clamp(d, 0.0, 1.0), 7.0) * 0.3;
    gl_FragColor = vec4(uColor, (edge + trail) * uPower);
  }`

interface Particle {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  age: number
  life: number
  size: number
  drag: number
  color: THREE.Color
}

export interface Burst {
  count: number
  color: THREE.ColorRepresentation
  speed: number
  size: number
  life: number
}

/** Light, sparks, rubble and shock waves. All glows share a single draw call. */
export function createEffects(scene: THREE.Scene, rock: THREE.BufferGeometry, rockMap: THREE.Texture) {
  const position = new Float32Array(GLOWS * 3)
  const color = new Float32Array(GLOWS * 4)
  const size = new Float32Array(GLOWS)
  const geometry = new THREE.BufferGeometry()

  const attributes = [
    new THREE.BufferAttribute(position, 3),
    new THREE.BufferAttribute(color, 4),
    new THREE.BufferAttribute(size, 1)
  ]

  attributes.forEach(attribute => attribute.setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('position', attributes[0])
  geometry.setAttribute('aColor', attributes[1])
  geometry.setAttribute('aSize', attributes[2])

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uScale: { value: 1 } },
    vertexShader: glowVertex,
    fragmentShader: glowFragment
  })

  const glows = new THREE.Points(geometry, material)

  glows.frustumCulled = false // rewritten every frame
  glows.renderOrder = 2

  const chunks = new THREE.InstancedMesh(
    rock,
    new THREE.MeshStandardMaterial({ map: rockMap, color: 0xb59a80, roughness: 1, flatShading: true }),
    CHUNKS
  )

  chunks.frustumCulled = false
  scene.add(glows, chunks)

  const rubble = Array.from({ length: CHUNKS }, () => ({
    at: new THREE.Vector3(0, 0, -999),
    speed: new THREE.Vector3(),
    spin: new THREE.Euler(),
    turn: new THREE.Euler(),
    size: 0,
    life: 0
  }))

  const rings = Array.from({ length: RINGS }, () => {
    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: new THREE.Color() }, uPower: { value: 0 } },
        vertexShader: waveVertex,
        fragmentShader: waveFragment
      })
    )

    ring.visible = false
    scene.add(ring)

    return { ring, age: 0, life: 1, reach: 1 }
  })

  const flash = new THREE.PointLight(0xffd9a0, 0, 26, 1.4)

  scene.add(flash)

  const particles: Particle[] = []
  const ink = new THREE.Color()
  const matrix = new THREE.Matrix4()
  const turn = new THREE.Quaternion()
  const scale = new THREE.Vector3()
  const spread = () => Math.random() - 0.5
  let used = 0
  let nextRubble = 0
  let nextRing = 0

  const glow = (x: number, y: number, z: number, radius: number, tint: THREE.Color, alpha: number) => {
    if (used >= GLOWS) return

    // Hundreds of times a frame, so no arrays are made here.
    const p = used * 3
    const c = used * 4

    position[p] = x
    position[p + 1] = y
    position[p + 2] = z
    color[c] = tint.r
    color[c + 1] = tint.g
    color[c + 2] = tint.b
    color[c + 3] = alpha
    size[used++] = radius * 2
  }

  return {
    setScale(pixels: number) {
      material.uniforms.uScale.value = pixels
    },

    /** A light for this frame only, for things that move by themselves. */
    glow(x: number, y: number, radius: number, tint: THREE.ColorRepresentation, alpha = 1, z = 0) {
      glow(x, y, z, radius, ink.set(tint), alpha)
    },
    spark(at: Partial<Particle> & { x: number; y: number; color: THREE.Color; life: number; size: number }) {
      if (particles.length < GLOWS - 300) particles.push({ z: 0, vx: 0, vy: 0, vz: 0, age: 0, drag: 0, ...at })
    },
    burst(x: number, y: number, { count, color: tint, speed, size: radius, life }: Burst) {
      const shade = new THREE.Color(tint)

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const push = speed * (0.25 + Math.random() * 0.95)

        this.spark({
          x,
          y,
          vx: Math.cos(angle) * push,
          vy: Math.sin(angle) * push,
          vz: spread() * speed * 0.8,
          drag: 2.4,
          life: life * (0.4 + Math.random() * 0.8),
          size: radius * (0.4 + Math.random()),
          color: shade
        })
      }
    },
    rubble(x: number, y: number, count: number, radius: number) {
      for (let i = 0; i < count; i++) {
        const piece = rubble[nextRubble++ % CHUNKS]

        piece.at.set(x + spread() * radius, y + spread() * radius, spread())
        piece.speed.set(spread() * (9 + radius * 6), spread() * (9 + radius * 6), spread() * 8)
        piece.turn.set(spread() * 14, spread() * 14, spread() * 14)
        piece.size = Math.min(radius, 1.4) * (0.08 + Math.random() * 0.16)
        piece.life = 0.7 + Math.random() * 0.7
      }
    },
    wave(x: number, y: number, reach: number, tint: THREE.ColorRepresentation, life = 0.5) {
      const next = rings[nextRing++ % RINGS]

      next.ring.position.set(x, y, 0.2)
      next.ring.material.uniforms.uColor.value.set(tint)
      next.ring.visible = true
      Object.assign(next, { age: 0, life, reach })
    },
    flash(x: number, y: number, power: number) {
      flash.position.set(x, y, 5)
      flash.intensity = Math.max(flash.intensity, power)
    },

    clear() {
      particles.length = 0
      rubble.forEach(piece => {
        piece.life = 0
      })
      rings.forEach(({ ring }) => {
        ring.visible = false
      })
    },

    /** Call before the frame's own glows are added. */
    update(dt: number) {
      used = 0
      flash.intensity *= Math.exp(-9 * dt)

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]

        p.age += dt

        if (p.age >= p.life) {
          particles[i] = particles[particles.length - 1]
          particles.pop()
          continue
        }

        const slow = Math.exp(-p.drag * dt)
        const left = 1 - p.age / p.life

        p.vx *= slow
        p.vy *= slow
        p.vz *= slow
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.z += p.vz * dt
        glow(p.x, p.y, p.z, p.size * (0.35 + left * 0.65), p.color, left)
      }

      rubble.forEach((piece, i) => {
        piece.life -= dt
        piece.at.addScaledVector(piece.speed, dt)
        piece.spin.set(
          piece.spin.x + piece.turn.x * dt,
          piece.spin.y + piece.turn.y * dt,
          piece.spin.z + piece.turn.z * dt
        )
        scale.setScalar(piece.life > 0 ? piece.size * Math.min(1, piece.life * 3) : 0)
        chunks.setMatrixAt(i, matrix.compose(piece.at, turn.setFromEuler(piece.spin), scale))
      })
      chunks.instanceMatrix.needsUpdate = true

      rings.forEach(each => {
        if (!each.ring.visible) return
        each.age += dt
        const t = Math.min(1, each.age / each.life)

        each.ring.scale.setScalar(0.2 + each.reach * (1 - (1 - t) ** 3))
        each.ring.material.uniforms.uPower.value = (1 - t) ** 1.5
        each.ring.visible = t < 1
      })
    },

    /** Call after them. */
    commit() {
      geometry.setDrawRange(0, used)
      attributes.forEach(attribute => {
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0, used * attribute.itemSize)
        attribute.needsUpdate = true
      })
    }
  }
}

export type Effects = ReturnType<typeof createEffects>
