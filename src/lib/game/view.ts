import * as THREE from 'three'

import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

import { createBackdrop } from './backdrop'
import { createEffects } from './effects'
import { FIELD_HEIGHT, FIELD_WIDTH, type Foe, type FoeKind, type GameEvent, type GameState } from './engine'
import { LEVELS } from './levels'
import { createAlien, createBoss, createMeteorMaterial, createRocks } from './models'
import { createShip } from './ship'

const FOV = 40
const HALF_FOV = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
const SHOWCASE = 3.95 // the galaxy at its best, for the title
const MAX_PIXEL_RATIO = 1.75
const LOWEST_PIXEL_RATIO = 0.75

const GLOW: Record<FoeKind, number> = {
  small: 0xffa860,
  medium: 0xff9a50,
  large: 0xff8a40,
  drifter: 0x5dffb0,
  diver: 0xff5d5d,
  gunner: 0xc79bff,
  boss: 0xffd9a0
}

const OURS = 0x7fd4ff
const THEIRS = 0xff4a6a

export interface GameView {
  dispose: () => void

  /** How wide the field may be, in the engine's units. */
  readonly fieldWidth: number

  /** Shows one moment of the game, and what just happened in it. */
  draw: (state: GameState, events: GameEvent[], dt: number) => void

  /** Clears away what is left of the last game. */
  reset: () => void
  toField: (clientX: number, clientY: number) => { x: number; y: number }
  toScreen: (x: number, y: number) => { x: number; y: number }
}

interface Options {
  mount: HTMLElement
  still: boolean // the visitor asked for less motion
  onResize: () => void
  onLost: () => void
}

/** Throws when WebGL cannot start; calls onLost if it stops later. */
export function createGameView({ mount, still, onResize, onLost }: Options): GameView {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  const canvas = renderer.domElement

  renderer.setClearColor(0x020206, 1)
  renderer.autoClear = false // two layers, see `draw`
  mount.append(canvas)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400)

  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x2a1c14, 1.1))
  const sunlight = new THREE.DirectionalLight(0xfff0dc, 2.6)

  sunlight.position.set(-6, 9, 8)
  scene.add(sunlight)

  // ── Textures ───────────────────────────────────────────────────────────
  const loader = new THREE.TextureLoader()
  const maps = new Map<string, THREE.Texture>()

  const mapOf = (url: string) => {
    let map = maps.get(url)

    if (!map) {
      map = loader.load(url)
      map.colorSpace = THREE.SRGBColorSpace
      maps.set(url, map)
    }

    return map
  }

  // Metal needs something to reflect. A small studio does; it is never seen.
  const studio = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const reflections = studio.fromScene(room, 0.03)

  room.dispose()
  studio.dispose()
  scene.environment = reflections.texture
  scene.environmentIntensity = 0.55

  // ── What lies behind the fight ─────────────────────────────────────────
  const backdrop = createBackdrop({ light: window.innerWidth < 960 })

  /** Where the field ends, on windows wider than it. */
  const edges = [-1, 1].map(side => {
    const edge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.05, FIELD_HEIGHT * 1.6),
      new THREE.MeshBasicMaterial({ color: 0x7fa8ff, transparent: true, opacity: 0.16 })
    )

    scene.add(edge)

    return { edge, side }
  })

  // ── What flies ─────────────────────────────────────────────────────────
  const rocks = createRocks()
  const effects = createEffects(scene, rocks[0], mapOf('/textures/2k_mercury.jpg'))
  const ship = createShip()
  const actors = new Map<number, Actor>()
  let dying: { actor: Actor; x: number; y: number; age: number; next: number; radius: number } | null = null
  let time = 0
  let shake = 0
  let age = SHOWCASE // of the galaxy, see galaxy.ts
  let rush = 1 // how fast space goes by
  let lean = 0
  const target = { x: 0, y: 0 } // where the ship is, for whoever aims at it

  scene.add(ship.object)

  const makeActor = (foe: Foe, level: number): Actor => {
    if (foe.kind === 'boss') {
      const boss = createBoss(level, LEVELS[level - 1], foe.radius)

      return {
        object: boss.object,
        flash: collectMaterials(boss.object),
        lamps: boss.lamps,
        move(dt, each) {
          boss.spinning.rotation.z += dt * (each.health < each.maxHealth / 2 ? 1.6 : 0.7)
          boss.object.rotation.set(0.25 + Math.sin(time * 0.9) * 0.08, each.vx * 0.05, 0)

          // The barrels point down when it is not turned.
          const aim = Math.atan2(target.x - each.x, each.y - target.y)

          boss.turret.rotation.z += (aim - boss.turret.rotation.z) * (1 - Math.exp(-6 * dt))
        }
      }
    }

    if (foe.kind === 'small' || foe.kind === 'medium' || foe.kind === 'large') {
      const rock = new THREE.Mesh(
        rocks[foe.id % rocks.length],
        createMeteorMaterial(foe.kind, mapOf('/textures/2k_mercury.jpg'))
      )

      const spin = { x: ((foe.id * 7) % 5) - 2, y: ((foe.id * 3) % 5) - 2 }

      rock.scale.setScalar(foe.radius * 1.12)
      rock.rotation.set(foe.id, foe.id * 2, 0)

      return {
        object: rock,
        flash: [rock.material],
        move(dt) {
          rock.rotation.x += (spin.x + 0.5) * 0.7 * dt
          rock.rotation.y += (spin.y + 0.5) * 0.7 * dt
        }
      }
    }

    const { kind } = foe
    const alien = createAlien(kind)

    return {
      object: alien,
      flash: collectMaterials(alien),
      move(dt, each) {
        if (kind === 'drifter') alien.rotation.set(-0.5, each.vx * 0.08, alien.rotation.z + dt * 2)
        else alien.rotation.set(0, each.vx * 0.09, 0)
      }
    }
  }

  const removeActor = (actor: Actor) => {
    scene.remove(actor.object)
    actor.object.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return

      // Rocks are shared by every meteor.
      if (!rocks.includes(object.geometry)) object.geometry.dispose()
      object.material.dispose()
    })
  }

  // One of each, never shown. They keep the compiled shaders alive, which three.js
  // would otherwise drop with the last alien and compile again in mid-fight.
  const spares = new THREE.Group()

  spares.add(
    createAlien('drifter'),
    createAlien('diver'),
    createAlien('gunner'),
    createBoss(LEVELS.length, LEVELS[LEVELS.length - 1], 1).object,
    new THREE.Mesh(rocks[0], createMeteorMaterial('small', mapOf('/textures/2k_mercury.jpg')))
  )
  scene.add(spares)
  renderer.compile(scene, camera)
  spares.visible = false

  const jolt = (amount: number) => {
    if (!still) shake = Math.min(1.4, shake + amount)
  }

  const explode = (x: number, y: number, radius: number, tint: number) => {
    effects.burst(x, y, { count: 14 + radius * 22, color: tint, speed: 5 + radius * 5, size: 0.5, life: 0.7 })
    effects.burst(x, y, { count: 6 + radius * 8, color: 0xfff1cf, speed: 3 + radius * 3, size: 0.8, life: 0.35 })
    effects.burst(x, y, { count: 5, color: 0xff7a30, speed: 1 + radius * 1.6, size: radius * 1.5, life: 0.4 })
    effects.wave(x, y, 1.2 + radius * 2, tint, 0.35 + radius * 0.12)
    effects.flash(x, y, 30 + radius * 60)
  }

  const show = (event: GameEvent, state: GameState) => {
    const { accent } = LEVELS[state.level - 1]

    switch (event.type) {
      case 'shot':
        effects.flash(event.x, event.y, 5)
        break
      case 'struck':
        effects.burst(event.x, event.y, { count: 4, color: GLOW[event.kind], speed: 6, size: 0.28, life: 0.25 })
        break
      case 'destroyed':
        explode(event.x, event.y, event.radius, GLOW[event.kind])
        if (event.kind in ROCK) effects.rubble(event.x, event.y, 4 + event.radius * 6, event.radius)
        jolt(event.radius * 0.18)
        break
      case 'closeCall':
        effects.wave(event.x, event.y, 1.3, 0x9fe8ff, 0.3)
        break
      case 'charge':
        effects.wave(event.x, event.y, 5, accent, 0.5)
        jolt(0.3)
        break
      case 'shipHit':
        explode(event.x, event.y, 1.6, 0xff7a3c)
        effects.wave(event.x, event.y, 9, 0xff7a3c, 0.7)
        jolt(0.9)
        break

      case 'bossDown': {
        const actor = [...actors.values()].find(each => each.boss)

        if (!actor) break
        actors.forEach((each, id) => {
          if (each === actor) actors.delete(id)
        })
        dying = { actor, x: event.x, y: event.y, age: 0, next: 0, radius: event.radius }
        break
      }

      case 'firepower':
        effects.wave(state.ship.x, state.ship.y, 3.5, 0xe8d09a, 0.8)
        effects.burst(state.ship.x, state.ship.y, { count: 40, color: 0xe8d09a, speed: 6, size: 0.35, life: 0.9 })
        break
    }
  }

  /** A boss breaks up over a second before the last blast. */
  const drawDying = (dt: number, accent: string) => {
    if (!dying) return
    const { actor, x, y, radius } = dying

    dying.age += dt
    dying.next -= dt
    actor.object.position.set(x + (Math.random() - 0.5) * 0.25, y + (Math.random() - 0.5) * 0.25, 0)
    actor.object.rotation.z += dt * 0.6

    if (dying.next <= 0) {
      dying.next = 0.11
      explode(
        x + (Math.random() - 0.5) * radius * 1.8,
        y + (Math.random() - 0.5) * radius * 1.8,
        0.6 + Math.random() * 0.5,
        0xffa040
      )
      jolt(0.12)
    }

    if (dying.age < 1.1) return
    explode(x, y, radius * 1.5, 0xffc070)
    effects.burst(x, y, { count: 160, color: accent, speed: 20, size: 0.6, life: 1.4 })
    effects.burst(x, y, { count: 26, color: 0xff6a20, speed: 7, size: radius * 1.3, life: 1 })
    effects.burst(x, y, { count: 10, color: 0xffe0a0, speed: 3, size: radius * 1.5, life: 0.5 })
    effects.rubble(x, y, 40, radius)
    effects.wave(x, y, 16, accent, 1)
    effects.wave(x, y, 9, 0xffffff, 0.6)
    effects.flash(x, y, 400)
    jolt(1.2)
    removeActor(actor)
    dying = null
  }

  // ── Size ───────────────────────────────────────────────────────────────
  let width = 1
  let height = 1
  let distance = FIELD_HEIGHT / 2 / HALF_FOV
  let fieldWidth = 14
  const highest = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
  let pixelRatio = highest
  let frames = 0
  let elapsed = 0

  const applySize = () => {
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(width, height)
    effects.setScale((height * pixelRatio) / 2 / HALF_FOV)
    backdrop.setSize(width, height, pixelRatio, HALF_FOV, fieldWidth / (distance * HALF_FOV * 2 * (width / height)))
  }

  const resize = () => {
    if (!mount.clientWidth || !mount.clientHeight) return
    width = mount.clientWidth
    height = mount.clientHeight
    const aspect = width / height

    // A very narrow window sees further, so that the smallest field still fits.
    const seen = Math.max(FIELD_HEIGHT, FIELD_WIDTH.min / aspect)

    distance = seen / 2 / HALF_FOV
    fieldWidth = Math.min(FIELD_WIDTH.max, Math.max(FIELD_WIDTH.min, seen * aspect))
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    edges.forEach(({ edge, side }) => {
      edge.position.x = (side * fieldWidth) / 2
      edge.visible = seen * aspect > fieldWidth + 0.5
    })
    applySize()
    onResize()
  }

  const observer = new ResizeObserver(resize)

  observer.observe(mount)
  resize()

  /**
   * Slow devices get fewer pixels, not fewer frames, and get them back when all
   * is smooth. A device that is no faster for it, such as a phone that saves its
   * battery at 30 frames a second, keeps the sharp picture.
   */
  let smooth = 0
  let limit = highest // lowered when going back up turns out too much
  let raised = false
  let before: { fps: number; pixelRatio: number } | null = null
  let settled = false
  let warmingUp = true // loading makes the first moments slow

  const adaptQuality = (dt: number) => {
    if (!dt || settled) return
    frames++
    elapsed += dt
    if (elapsed < 1.5) return
    const fps = frames / elapsed

    frames = elapsed = 0

    if (warmingUp) {
      warmingUp = false

      return
    }

    let next = pixelRatio

    if (before && fps < before.fps * 1.1 && fps < 50) {
      next = before.pixelRatio
      settled = true
    } else if (fps < 50) {
      next = Math.max(LOWEST_PIXEL_RATIO, pixelRatio - 0.25)
      if (raised) limit = next
    } else if (++smooth > 8) next = Math.min(limit, pixelRatio + 0.25)

    before = next < pixelRatio ? { fps, pixelRatio } : null
    if (next === pixelRatio) return
    smooth = 0
    raised = next > pixelRatio
    pixelRatio = next
    applySize()
  }

  const onContextLost = (e: Event) => {
    e.preventDefault()
    onLost()
  }

  canvas.addEventListener('webglcontextlost', onContextLost)

  // ── Frames ─────────────────────────────────────────────────────────────
  const flame = new THREE.Color(0x5fb8ff)
  const ember = new THREE.Color(0xff9a50)
  const lampAt = new THREE.Vector3()

  const drawSpace = (state: GameState, dt: number) => {
    const between = state.phase === 'cleared' && state.clock > 1.4

    rush += ((between && !still ? 16 : 1) - rush) * (1 - Math.exp(-3 * dt))

    // Time passes with the fight, and races between the levels.
    const target = ageOf(state)
    const pace = target < age ? 1.6 : between ? 1.1 : 0.5

    age += (target - age) * (1 - Math.exp(-pace * dt))
    backdrop.update(age, rush, dt)
  }

  const drawShip = (state: GameState, dt: number) => {
    const { x, y, vx, vy, safe } = state.ship

    lean += (THREE.MathUtils.clamp(vx * 0.045, -0.75, 0.75) - lean) * (1 - Math.exp(-12 * dt))
    ship.object.position.set(x, y, 0)
    ship.object.scale.setScalar(state.ship.scale)

    // Nose slightly down, which shows its back and engines to the camera.
    ship.object.rotation.set(-0.32 + THREE.MathUtils.clamp(-vy * 0.012, -0.22, 0.22), lean, 0)
    ship.arm(state.firepower)

    // Reduced motion keeps the ship faint instead of blinking.
    const blink = safe > 0 && state.lives > 0 && !still && Math.floor(safe * 12) % 2 === 0

    ship.object.visible = state.lives > 0 && !blink
    if (state.lives === 0) return
    if (safe > 0) effects.glow(x, y, 1.7, OURS, 0.3)
    const size = state.ship.scale

    ship.nozzles.forEach(nozzle => {
      const from = x + nozzle.x * size * Math.cos(lean)
      const tail = y + nozzle.y * size
      const flicker = Math.random() * 0.08

      effects.glow(from, tail, 0.34 + flicker, 0xd8f2ff, 0.9, 0.1)
      ;[0.16, 0.34, 0.54, 0.76].forEach((back, i) =>
        effects.glow(from - vx * back * 0.012, tail - back - flicker, 0.3 - i * 0.05, OURS, 0.75 - i * 0.16)
      )
      if (Math.random() < 0.5)
        effects.spark({
          x: from,
          y: tail - 0.3,
          vx: (Math.random() - 0.5) * 1.4,
          vy: -8 - Math.random() * 4,
          life: 0.3,
          size: 0.2,
          color: flame
        })
    })
  }

  const drawFoes = (state: GameState, dt: number) => {
    Object.assign(target, { x: state.ship.x, y: state.ship.y })
    const alive = new Set<number>()

    state.foes.forEach(foe => {
      let actor = actors.get(foe.id)

      if (!actor) {
        actor = { ...makeActor(foe, state.level), boss: foe.kind === 'boss' }
        actors.set(foe.id, actor)
        scene.add(actor.object)
      }

      alive.add(foe.id)
      actor.object.position.set(foe.x, foe.y, 0)
      actor.move(dt, foe)

      const heat = Math.max(0, 1 - foe.struck / 0.12)

      // A boss is hit all the time, and would otherwise stay white.
      actor.flash.forEach(material => material.emissive.setScalar(heat * (actor.boss ? 0.045 : 0.35)))
      actor.lamps?.forEach(lamp => {
        lamp.getWorldPosition(lampAt)
        effects.glow(lampAt.x, lampAt.y, foe.radius * 0.3, LEVELS[state.level - 1].accent, 0.75, lampAt.z + 0.4)
      })
      if (foe.kind in ROCK) return
      effects.glow(
        foe.x,
        foe.y,
        foe.radius * 1.9,
        foe.kind === 'boss' ? LEVELS[state.level - 1].accent : GLOW[foe.kind],
        0.28,
        -0.5
      )

      if (foe.kind === 'diver' && foe.vy < -6)
        effects.spark({ x: foe.x, y: foe.y + 0.6, vy: 3, life: 0.3, size: 0.4, color: ember })
    })

    actors.forEach((actor, id) => {
      if (alive.has(id)) return
      removeActor(actor)
      actors.delete(id)
    })
  }

  const drawShots = (state: GameState) => {
    state.shots.forEach(({ x, y, vx, vy }) => {
      effects.glow(x, y, 0.42, OURS)
      effects.glow(x - vx * 0.012, y - vy * 0.012, 0.34, OURS, 0.7)
      effects.glow(x - vx * 0.024, y - vy * 0.024, 0.26, OURS, 0.4)
    })
    state.foeShots.forEach(({ id, x, y }) => {
      // A white heart in a wide halo: nothing in the backdrop looks like it.
      effects.glow(x, y, 0.8 + (still ? 0 : Math.sin(time * 14 + id) * 0.08), THEIRS)
      effects.glow(x, y, 0.36, 0xffffff)
    })
  }

  return {
    get fieldWidth() {
      return fieldWidth
    },
    draw(state, events, dt) {
      time += dt
      adaptQuality(dt)
      effects.update(dt)
      events.forEach(event => show(event, state))
      drawSpace(state, dt)
      drawDying(dt, LEVELS[state.level - 1].accent)
      drawFoes(state, dt)
      drawShots(state)
      drawShip(state, dt)
      effects.commit()

      shake *= Math.exp(-5 * dt)
      const drift = still ? 0 : state.ship.x * 0.03

      camera.position.set(drift + (Math.random() - 0.5) * shake * 0.9, (Math.random() - 0.5) * shake * 0.9, distance)
      backdrop.render(renderer, camera.position)
      renderer.render(scene, camera)
    },
    reset() {
      if (dying) removeActor(dying.actor)
      dying = null
      shake = 0
      effects.clear()
    },
    toField(clientX, clientY) {
      const box = canvas.getBoundingClientRect()
      const perPixel = (distance * HALF_FOV * 2) / box.height

      return {
        x: (clientX - box.left - box.width / 2) * perPixel,
        y: (box.top + box.height / 2 - clientY) * perPixel
      }
    },
    toScreen(x, y) {
      const perUnit = height / (distance * HALF_FOV * 2)

      return { x: width / 2 + x * perUnit, y: height / 2 - y * perUnit }
    },
    dispose() {
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost', onContextLost)
      scene.traverse(object => {
        if (!('geometry' in object)) return
        const { geometry, material } = object as THREE.Mesh

        geometry.dispose()
        ;[material].flat().forEach(each => each.dispose())
      })
      rocks.forEach(rock => rock.dispose())
      maps.forEach(map => map.dispose())
      reflections.dispose()
      backdrop.dispose()
      renderer.dispose()
      renderer.forceContextLoss() // browsers allow only a few contexts
      canvas.remove()
    }
  }
}

/** How old the galaxy is at this moment of the game, from 0 to 5. */
function ageOf({ level, phase, clock, lives }: GameState) {
  if (level === 1 && phase === 'wave' && clock === 0) return SHOWCASE // nobody flies yet
  if (phase === 'won' || (phase === 'cleared' && level === LEVELS.length)) return SHOWCASE // saved
  if (lives === 0) return level - 0.2

  if (phase === 'wave') return level - 1 + (clock / LEVELS[level - 1].seconds) * 0.7

  return phase === 'cleared' ? level : level - 0.2
}

const ROCK = { small: true, medium: true, large: true }

interface Actor {
  object: THREE.Object3D
  flash: THREE.MeshStandardMaterial[] // what lights up when hit
  lamps?: THREE.Object3D[]
  move: (dt: number, foe: Foe) => void
  boss?: boolean
}

function collectMaterials(object: THREE.Object3D) {
  const found = new Set<THREE.MeshStandardMaterial>()

  object.traverse(each => {
    if (each instanceof THREE.Mesh && each.material instanceof THREE.MeshStandardMaterial) found.add(each.material)
  })

  return [...found]
}
