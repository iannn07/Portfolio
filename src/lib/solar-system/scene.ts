import { gsap } from 'gsap'
import * as THREE from 'three'

import { PLANETS } from '@/constants/solarSystem'
import { getIntroStage } from '@/lib/intro'
import { planFlight } from './flight'
import { playIntro } from './intro'
import {
  createLabelLayer,
  createOrbitPace,
  easing,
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

const FOV = 46
const HOME_DIRECTION = new THREE.Vector3(0, 11, 12.5)
const PHONE_DIRECTION = new THREE.Vector3(0, 15, 8.5)
const SIDE_RIM = 10.7 // the outermost orbit plus Saturn's ring
const ORBIT_RIM = 9.2 // the same, without the ring's width
const MAX_PIXEL_RATIO = 1.5
const MAX_HOME_SCALE = 10 // far enough for a tall, narrow window
const STARS = 1600
const SUN_SIZE = 0.75
const GLOW_SIZE = 6

const THEMES = {
  dark: {
    ground: 0x000000,
    line: 0xffffff,
    star: 0xffffff,
    sun: 0xfff2d8,
    glow: 0xffffff,
    blending: THREE.AdditiveBlending
  },
  light: {
    ground: 0xf5f5f0,
    line: 0x000000,
    star: 0x3a3a3a,
    sun: 0xf0a040,
    glow: 0xffb050,
    blending: THREE.NormalBlending
  }
}

const starVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uExpand; // the intro: from one point to the whole sky
  attribute float aSize;
  attribute float aPhase;
  varying float vAlpha;
  void main() {
    float expand = clamp(uExpand * 1.3 - fract(aPhase * 0.159) * 0.3, 0.0, 1.0);
    expand = 1.0 - pow(1.0 - expand, 3.0);
    vec4 mv = modelViewMatrix * vec4(position * mix(0.0015, 1.0, expand), 1.0);
    gl_Position = projectionMatrix * mv;
    float size = aSize * mix(0.05, 1.0, expand);
    gl_PointSize = min(size * uPixelRatio * 140.0 / max(-mv.z, 0.5), 30.0);
    vAlpha = 0.6 + 0.4 * sin(uTime * 1.2 + aPhase);
  }`

const starFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uFade;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * vAlpha * uFade);
  }`

function createStars() {
  const position = new Float32Array(STARS * 3)
  const size = new Float32Array(STARS)
  const phase = new Float32Array(STARS)
  const at = new THREE.Vector3()

  for (let i = 0; i < STARS; i++) {
    at.randomDirection().multiplyScalar(60 + Math.random() * 70)
    at.toArray(position, i * 3)
    size[i] = 0.8 + Math.random() * Math.random() * 2.6
    phase[i] = Math.random() * Math.PI * 2
  }

  const geometry = new THREE.BufferGeometry()

  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uColor: { value: new THREE.Color() },
      uExpand: { value: 1 },
      uFade: { value: 1 }
    },
    vertexShader: starVertex,
    fragmentShader: starFragment
  })

  return new THREE.Points(geometry, material)
}

function createGlowTexture() {
  const canvas = document.createElement('canvas')

  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)

  gradient.addColorStop(0, 'rgba(255,236,200,1)')
  gradient.addColorStop(0.25, 'rgba(255,214,150,.45)')
  gradient.addColorStop(1, 'rgba(255,200,120,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)

  return new THREE.CanvasTexture(canvas)
}

function createOrbitGeometry() {
  const points = Array.from({ length: 161 }, (_, i) => {
    const t = (i / 160) * Math.PI * 2

    return new THREE.Vector3(Math.cos(t), 0, Math.sin(t))
  })

  return new THREE.BufferGeometry().setFromPoints(points)
}

/** The ring texture is a strip from the inner edge to the outer edge. */
function createRingGeometry(inner: number, outer: number) {
  const geometry = new THREE.RingGeometry(inner, outer, 128, 1)
  const { position, uv } = geometry.attributes
  const at = new THREE.Vector3()

  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i)
    uv.setXY(i, (at.length() - inner) / (outer - inner), 0.5)
  }

  return geometry
}

function placeOnOrbit(mesh: THREE.Object3D, radius: number, angle: number) {
  mesh.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
}

/** Throws when WebGL cannot start; calls onLost if it stops later. */
export function createSolarScene(
  options: SolarSystemOptions & { caption: HTMLElement; onLost: () => void }
): SolarSystemView {
  const { mount, labels, caption, onLost } = options

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  })

  const canvas = renderer.domElement

  mount.append(canvas)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 500)
  const look = new THREE.Vector3()
  const view = { x: 0, y: 0 } // framing offset, in pixels

  // ── Sky and Sun ────────────────────────────────────────────────────────
  const stars = createStars()
  const sphere = new THREE.SphereGeometry(1, 72, 48)

  // Drawn after its glow, which would otherwise cut across the Sun's edge when
  // the camera is close, and before the rest, such as Saturn's ring in front.
  const sun = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ transparent: true }))

  sun.renderOrder = -1
  sun.scale.setScalar(SUN_SIZE)

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture(),
      depthWrite: false,
      transparent: true
    })
  )

  glow.renderOrder = -2
  glow.scale.setScalar(GLOW_SIZE)
  scene.add(stars, sun, glow)
  scene.add(new THREE.AmbientLight(0xffffff, 0.55))
  scene.add(new THREE.PointLight(0xfff0dc, 5, 0, 0)) // sunlight, no falloff

  // ── Planets ────────────────────────────────────────────────────────────
  let disposed = false
  const loader = new THREE.TextureLoader()
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  const loadMap = (url: string, material: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial, tint = 0xffffff) =>
    loader.load(url, map => {
      if (disposed) return map.dispose()
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = anisotropy
      material.map = map
      material.color.set(tint)
      material.opacity = 1
      material.needsUpdate = true
    })

  const orbitGeometry = createOrbitGeometry()

  const wide = labels.length > 0 // the hero text sits beside the system

  // Phones look from higher up, to fill their upright frame.
  const direction = wide ? HOME_DIRECTION : PHONE_DIRECTION

  const bodies = PLANETS.map((planet, i) => {
    const orbit = new THREE.Line(orbitGeometry, new THREE.LineBasicMaterial({ transparent: true, opacity: 0.16 }))

    orbit.scale.set(planet.orbitRadius, 1, planet.orbitRadius)

    const material = new THREE.MeshStandardMaterial({
      color: planet.color,
      roughness: 0.92,
      metalness: 0
    })

    loadMap(planet.texture, material)
    const mesh = new THREE.Mesh(sphere, material)

    mesh.rotation.order = 'ZYX' // spin about the tilted axis
    mesh.rotation.z = -THREE.MathUtils.degToRad(planet.tilt)
    mesh.rotation.y = planet.initialAngle * 3

    if (planet.ring) {
      const ringMaterial = new THREE.MeshBasicMaterial({
        color: planet.color,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false
      })

      loadMap(planet.ring.texture, ringMaterial, 0xd9d2c4)
      const ring = new THREE.Mesh(createRingGeometry(planet.ring.inner, planet.ring.outer), ringMaterial)

      ring.rotation.x = -Math.PI / 2
      mesh.add(ring)
    }

    // In place from the start: a shared link flies here before the first frame.
    placeOnOrbit(mesh, planet.orbitRadius, orbitAngles[i])
    scene.add(orbit, mesh)

    return {
      ...planet,
      mesh,
      orbit,
      growth: 1, // eases up while highlighted
      birth: 1 // from 0 during the intro
    }
  })

  // ── Theme ──────────────────────────────────────────────────────────────
  const applyTheme = () => {
    const light = document.documentElement.dataset.theme === 'light'
    const theme = light ? THEMES.light : THEMES.dark

    renderer.setClearColor(theme.ground, 1)
    stars.material.uniforms.uColor.value.set(theme.star)
    stars.material.blending = theme.blending
    sun.material.color.set(theme.sun)
    glow.material.color.set(theme.glow)
    glow.material.blending = theme.blending
    bodies.forEach(({ orbit }) => orbit.material.color.set(theme.line))
  }

  const themeObserver = new MutationObserver(applyTheme)

  themeObserver.observe(document.documentElement, {
    attributeFilter: ['data-theme']
  })
  applyTheme()

  // ── Framing ────────────────────────────────────────────────────────────
  const home = { position: direction.clone(), view: { x: 0, y: 0 } }
  let width = 0 // until the first measurement
  let height = 0
  let open = -1
  let flight: gsap.core.Timeline | null = null

  /** A circle's box on screen, seen from a camera position. */
  const boxOf = (radius: number, position: THREE.Vector3, offsetX: number) => {
    const probe = camera.clone()

    probe.position.copy(position)
    probe.lookAt(0, 0, 0)
    probe.setViewOffset(width, height, offsetX, 0, width, height)
    probe.updateMatrixWorld()
    const box = new THREE.Box2()
    const at = new THREE.Vector3()

    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2

      at.set(Math.cos(t) * radius, 0, Math.sin(t) * radius).project(probe)
      if (at.z > 1) return null // behind the camera
      box.expandByPoint(new THREE.Vector2((at.x * 0.5 + 0.5) * width, (-at.y * 0.5 + 0.5) * height))
    }

    return box
  }

  /** Pull home back until the orbits fit, then centre it in the free space. */
  const fitHome = () => {
    const space = spaceIn(options)
    const margin = wide ? 24 : 10
    const top = wide ? 68 : space.top + 8 // clear of the top bar
    const bottom = wide ? height - 104 : space.top + space.height - 8 // clear of the hints
    const offsetX = wide ? -width * 0.16 : 0

    for (let scale = 0.5; scale < MAX_HOME_SCALE; scale += 0.02) {
      const position = direction.clone().multiplyScalar(scale)
      const sides = boxOf(SIDE_RIM, position, offsetX)
      const orbit = boxOf(ORBIT_RIM, position, offsetX)

      if (!sides || !orbit) continue
      if (sides.min.x < margin || sides.max.x > width - margin) continue
      if (orbit.max.y - orbit.min.y > bottom - top) continue
      home.position = position
      home.view = {
        x: offsetX,
        y: (orbit.min.y + orbit.max.y) / 2 - (top + bottom) / 2
      }

      return
    }
  }

  /** Where the camera stands for the open planet, a little to its side. */
  const destination = () => {
    if (open < 0) return { ...home, look: new THREE.Vector3() }
    const { mesh, size } = bodies[open]
    const target = mesh.position.clone()

    const aside = target
      .clone()
      .normalize()
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), -1.25)
      .multiplyScalar(size * 5.6 + 1.6)

    const position = target.clone().add(aside)

    position.y = size * 1.6 + 0.5

    // Centre the planet in the space the panel leaves; see .drawer and .sheet.
    if (wide) return { position, look: target, view: { x: Math.min(width * 0.45, 520) / 2, y: 0 } }

    // The sheet leaves a fifth of the height: stand back until the planet's
    // radius is 0.08 of it.
    const distance = size / (0.08 * 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))

    position.sub(target).setLength(distance).add(target)

    return { position, look: target, view: { x: 0, y: height * 0.4 } }
  }

  const travel = (duration: number) => {
    flight?.kill()
    const to = destination()
    const path = planFlight(camera.position, to.position)
    const along = { t: 0 }

    flight = gsap
      .timeline({ defaults: { ease: 'power3.inOut', duration } })
      .to(along, { t: 1, onUpdate: () => path(along.t, camera.position) }, 0)
      .to(look, { x: to.look.x, y: to.look.y, z: to.look.z }, 0)
      .to(view, { ...to.view }, 0)
  }

  // ── Size and quality ───────────────────────────────────────────────────
  const highest = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
  const lowest = Math.min(1, highest)
  let pixelRatio = highest

  const applySize = () => {
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(width, height)
    stars.material.uniforms.uPixelRatio.value = pixelRatio
  }

  let skipIntro: (() => void) | null = null

  const startIntro = () => {
    skipIntro = playIntro(
      {
        scene,
        camera,
        view,
        home,
        starUniforms: {
          uExpand: stars.material.uniforms.uExpand as { value: number },
          uFade: stars.material.uniforms.uFade as { value: number }
        },
        sun,
        glow,
        orbits: orbitGeometry,
        bodies,
        caption,
        pixelRatio
      },
      () => {
        skipIntro = null
        travel(0.4) // home may have moved if the window was resized meanwhile
      }
    )
  }

  const resize = new ResizeObserver(() => {
    if (!mount.clientWidth || !mount.clientHeight) return
    width = mount.clientWidth
    height = mount.clientHeight
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    applySize()
    fitHome()
    if (getIntroStage() === 'waiting') startIntro()
    else if (!skipIntro) travel(0) // straight to the right framing for the new size
    frame(0, performance.now()) // resizing clears the canvas: redraw at once
  })

  resize.observe(mount)
  if (options.space) resize.observe(options.space)

  let frames = 0
  let elapsed = 0
  let slowSeconds = 0
  let smoothSeconds = 0

  /** Fewer pixels after 2 slow seconds, more again after 10 smooth ones. */
  const adaptQuality = (dt: number) => {
    frames++
    elapsed += dt
    if (elapsed < 1) return
    const fps = frames / elapsed

    frames = elapsed = 0
    slowSeconds = fps < 48 ? slowSeconds + 1 : 0
    smoothSeconds = fps > 56 ? smoothSeconds + 1 : 0
    let next = pixelRatio

    if (slowSeconds >= 2) next = Math.max(lowest, pixelRatio - 0.25)
    if (smoothSeconds >= 10) next = Math.min(highest, pixelRatio + 0.25)
    if (next === pixelRatio) return
    pixelRatio = next
    slowSeconds = smoothSeconds = 0
    applySize()
  }

  // ── Frames ─────────────────────────────────────────────────────────────
  const spots: Spot[] = PLANETS.map(() => ({ x: -999, y: -999, radius: 0 }))
  const sunSpot: Spot = { x: -999, y: -999, radius: 0 }
  const pointer = trackPointer(options, spots, sunSpot)
  let sunGrowth = 1 // eases up while highlighted
  const placeLabels = createLabelLayer(labels)
  const projected = new THREE.Vector3()
  const halfFov = Math.tan(THREE.MathUtils.degToRad(FOV) / 2)
  let highlighted: number | null = null
  const orbitPace = createOrbitPace()

  const frame = (dt: number, now: number) => {
    if (!width) return // nothing has a place yet, labels included
    adaptQuality(dt) // before drawing, as a new size clears the canvas
    const still = isStill()
    const pace = orbitPace(highlighted !== null || pointer.isNear(), dt)

    bodies.forEach((body, i) => {
      const { mesh, orbit, orbitRadius } = body

      // The planet being pointed at holds still; the others carry on.
      const held = still || i === open || i === highlighted

      if (!held) orbitAngles[i] += body.speed * dt * pace
      if (!still) mesh.rotation.y += body.spin * dt
      placeOnOrbit(mesh, orbitRadius, orbitAngles[i])
      const lit = i === highlighted

      body.growth += ((lit ? 1.2 : 1) - body.growth) * easing(10, dt)
      mesh.scale.setScalar(Math.max(0.001, body.size * body.growth * body.birth))
      const opacity = lit ? 0.6 : 0.16

      orbit.material.opacity += (opacity - orbit.material.opacity) * easing(8, dt)
    })

    // The intro grows the Sun by itself.
    if (!skipIntro) {
      sunGrowth += ((highlighted === SUN ? 1.18 : 1) - sunGrowth) * easing(10, dt)
      sun.scale.setScalar(SUN_SIZE * sunGrowth)
      glow.scale.setScalar(GLOW_SIZE * (1 + (sunGrowth - 1) * 1.8))
    }

    if (!still) {
      stars.rotation.y += dt * 0.004
      stars.material.uniforms.uTime.value = now / 1000
    }

    camera.setViewOffset(width, height, view.x, view.y, width, height)
    camera.lookAt(look)
    camera.updateMatrixWorld()

    bodies.forEach(({ mesh, size, growth }, i) => {
      projected.copy(mesh.position).project(camera)
      const inFront = projected.z < 1
      const distance = camera.position.distanceTo(mesh.position)

      spots[i].x = inFront ? (projected.x * 0.5 + 0.5) * width : -999
      spots[i].y = inFront ? (-projected.y * 0.5 + 0.5) * height : -999
      spots[i].radius = ((size * growth) / distance) * (height / 2 / halfFov)
    })
    projected.set(0, 0, 0).project(camera)
    sunSpot.x = (projected.x * 0.5 + 0.5) * width
    sunSpot.y = (-projected.y * 0.5 + 0.5) * height

    // Out of reach while a section is open: up close, it fills half the view.
    sunSpot.radius = open < 0 ? ((SUN_SIZE * sunGrowth) / camera.position.length()) * (height / 2 / halfFov) : 0
    placeSunLabel(options.sunLabel, sunSpot)
    if (!skipIntro) pointer.update()
    placeLabels(spots, width, height, dt)

    renderer.render(scene, camera)
  }

  const stop = runWhileVisible(mount, frame)

  const onContextLost = (e: Event) => {
    e.preventDefault()
    onLost()
  }

  canvas.addEventListener('webglcontextlost', onContextLost)

  return {
    fly(id) {
      const next = PLANETS.findIndex(p => p.id === id)

      if (next === open) return
      skipIntro?.()
      const duration = open < 0 ? 1.4 : 1.1

      open = next
      travel(isStill() ? 0 : duration)
    },
    highlight(index) {
      highlighted = index
    },
    dispose() {
      disposed = true
      stop()
      skipIntro?.()
      flight?.kill()
      resize.disconnect()
      themeObserver.disconnect()
      pointer.dispose()
      canvas.removeEventListener('webglcontextlost', onContextLost)
      scene.traverse(object => {
        if (!('material' in object)) return
        const { geometry, material } = object as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>

        geometry.dispose()
        material.map?.dispose()
        material.dispose()
      })
      renderer.dispose()
      renderer.forceContextLoss() // browsers allow only a few contexts
      canvas.remove()
    }
  }
}
