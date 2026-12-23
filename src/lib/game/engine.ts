import { LEVELS, type AlienKind, type BossMove } from './levels'

/**
 * The rules of the game, without graphics, sound or a clock of their own. The
 * same seed and the same steering always give the same game.
 *
 * The field is FIELD_HEIGHT tall and centred on zero, with y pointing up. Its
 * width follows the window.
 */
export const FIELD_HEIGHT = 20
export const FIELD_WIDTH = { min: 9, max: 16 }
export const LIVES = 3

const TOP = FIELD_HEIGHT / 2
const AVERAGE_WIDTH = 14 // what the levels are tuned for
const SHIP_SPEED = { keys: 14, pointer: 30 }
const SAFE_SECONDS = 2
const SHOT_SPEED = 30
const CLOSE = 0.5 // how near a miss must be to count as a close call
const WARNING_SECONDS = 2.6
const CLEARED_SECONDS = 3.4
const BOSS_HOME = 5.4
const RAM_DAMAGE = 12 // what a boss takes from a ship flown into it
const ARRIVAL_SECONDS = 0.9 // for the next ship to fly in
const SHIP_HOME = -6.5

/**
 * The ship's outline as circles, in the measures of `ship.ts`: what looks like a
 * hit is one, wings and all.
 */
const HULL = [
  { x: 0, y: 1.2, radius: 0.1 },
  { x: 0, y: 0.8, radius: 0.15 },
  { x: 0, y: 0.4, radius: 0.21 },
  { x: 0, y: 0, radius: 0.25 },
  { x: 0, y: -0.45, radius: 0.26 },
  { x: 0, y: -0.9, radius: 0.2 },
  ...[-1, 1].flatMap(side => [
    { x: side * 0.34, y: -0.2, radius: 0.16 },
    { x: side * 0.34, y: -0.95, radius: 0.15 },
    { x: side * 0.6, y: -0.45, radius: 0.32 },
    { x: side * 0.92, y: -0.58, radius: 0.22 },
    { x: side * 1.18, y: -0.75, radius: 0.13 }
  ])
]

/** A narrow field gets a smaller ship, or there would be no room to dodge. */
const fitTo = (width: number) => clamp(width / AVERAGE_WIDTH, 0.74, 1)
const shipScale = (width: number) => 0.64 * fitTo(width)

const POINTS = {
  small: 50,
  medium: 100,
  large: 200,
  drifter: 150,
  diver: 200,
  gunner: 300,
  closeCall: 25,
  boss: 2000, // × level
  untouched: 1000, // × level, for a level without a hit
  life: 5000 // for each one left at the end
}

const METEORS = {
  small: { radius: 0.5, health: 1 },
  medium: { radius: 0.9, health: 3 },
  large: { radius: 1.45, health: 8 }
}

const ALIENS: Record<AlienKind, { radius: number; health: number }> = {
  drifter: { radius: 0.75, health: 2 },
  diver: { radius: 0.65, health: 2 },
  gunner: { radius: 0.95, health: 5 }
}

/** What each firepower level shoots: where from, and how far off straight up. */
const GUNS: { every: number; barrels: { x: number; angle: number }[] }[] = [
  { every: 0.22, barrels: [{ x: 0, angle: 0 }] },
  {
    every: 0.21,
    barrels: [
      { x: -0.35, angle: 0 },
      { x: 0.35, angle: 0 }
    ]
  },
  {
    every: 0.2,
    barrels: [
      { x: 0, angle: 0 },
      { x: -0.4, angle: -0.08 },
      { x: 0.4, angle: 0.08 }
    ]
  },
  {
    every: 0.18,
    barrels: [
      { x: -0.25, angle: 0 },
      { x: 0.25, angle: 0 },
      { x: -0.65, angle: -0.12 },
      { x: 0.65, angle: 0.12 }
    ]
  },
  {
    every: 0.16,
    barrels: [
      { x: 0, angle: 0 },
      { x: -0.35, angle: -0.03 },
      { x: 0.35, angle: 0.03 },
      { x: -0.7, angle: -0.16 },
      { x: 0.7, angle: 0.16 }
    ]
  }
]

export type MeteorKind = keyof typeof METEORS
export type FoeKind = MeteorKind | AlienKind | 'boss'

interface Point {
  x: number
  y: number
}

interface Body extends Point {
  id: number
  vx: number
  vy: number
  radius: number
}

export interface Threat extends Body {
  counted: boolean // as a close call, at most once
}

export interface Foe extends Threat {
  kind: FoeKind
  health: number
  maxHealth: number
  age: number
  reload: number
  struck: number // seconds since the last hit, for the flash
  lane: number // the x it weaves around, or dives to
}

export interface Input {
  steer: Point // from the keys, -1 to 1 each way
  target: Point | null // from the pointer; wins over the keys
}

export type Phase = 'wave' | 'warning' | 'boss' | 'cleared' | 'over' | 'won'

export type GameEvent =
  | { type: 'level'; level: number }
  | { type: 'warning'; level: number }
  | { type: 'shot'; x: number; y: number }
  | { type: 'foeShot'; x: number; y: number }
  | { type: 'struck'; x: number; y: number; kind: FoeKind }
  | { type: 'split'; x: number; y: number }
  | { type: 'destroyed'; x: number; y: number; kind: FoeKind; radius: number; points: number }
  | { type: 'closeCall'; x: number; y: number; points: number }
  | { type: 'charge'; x: number; y: number }
  | { type: 'shipHit'; x: number; y: number; lives: number }
  | { type: 'bossDown'; x: number; y: number; radius: number; level: number; points: number }
  | { type: 'firepower'; firepower: number }
  | { type: 'untouched'; points: number }
  | { type: 'over' }
  | { type: 'won'; points: number }

export interface GameState {
  phase: Phase
  clock: number // seconds in this phase
  level: number // 1 to 5
  score: number
  lives: number
  firepower: number // 1 to 5
  width: number
  ship: Point & {
    vx: number
    vy: number
    scale: number
    safe: number // seconds left in which nothing can hit it
    arriving: number // seconds left until it takes orders
  }
  shots: Body[]
  foes: Foe[]
  foeShots: Threat[]
  boss: Foe | null // also in foes
}

export interface Game {
  readonly state: GameState
  step: (dt: number, input: Input) => GameEvent[]
  setWidth: (width: number) => void
}

export function createGame({ seed, width }: { seed: number; width: number }): Game {
  const random = createRandom(seed)
  const between = (min: number, max: number) => min + random() * (max - min)

  const state: GameState = {
    phase: 'wave',
    clock: 0,
    level: 1,
    score: 0,
    lives: LIVES,
    firepower: 1,
    width: clamp(width, FIELD_WIDTH.min, FIELD_WIDTH.max),
    ship: { x: 0, y: SHIP_HOME, vx: 0, vy: 0, scale: 1, safe: 0, arriving: 0 },
    shots: [],
    foes: [],
    foeShots: [],
    boss: null
  }

  state.ship.scale = shipScale(state.width)

  let events: GameEvent[] = []
  let nextId = 1
  let announced = false
  let untouched = true
  let gunReload = 0
  let nextMeteor = 1.2
  let nextAlien = 3.5
  let bossMove = { index: 0, clock: 0, turn: 0 }

  const level = () => LEVELS[state.level - 1]
  const half = () => state.width / 2

  const enter = (phase: Phase) => {
    state.phase = phase
    state.clock = 0
  }

  const award = (points: number) => {
    state.score += points

    return points
  }

  // ── Making things ──────────────────────────────────────────────────────
  const addFoe = (kind: FoeKind, at: Point, body: { radius: number; health: number }, vx: number, vy: number) => {
    const foe: Foe = {
      id: nextId++,
      kind,
      ...at,
      vx,
      vy,
      radius: body.radius,
      health: body.health,
      maxHealth: body.health,
      age: 0,
      reload: between(0.8, 1.8),
      struck: Infinity,
      lane: at.x,
      counted: false
    }

    state.foes.push(foe)

    return foe
  }

  const addMeteor = () => {
    const { meteorSpeed, large } = level()
    const roll = random()
    const kind: MeteorKind = roll < large ? 'large' : roll < large + 0.4 ? 'medium' : 'small'
    const body = METEORS[kind]
    const x = between(-half() + body.radius, half() - body.radius)
    const speed = between(...meteorSpeed) * (kind === 'large' ? 0.7 : 1)

    // Aimed at some point of the lower edge, so that no corner is safe.
    const drift = (between(-half(), half()) - x) * 0.35

    addFoe(kind, { x, y: TOP + body.radius + 0.5 }, body, (drift * speed) / FIELD_HEIGHT, -speed)
  }

  const addAlien = () => {
    const { aliens } = level()
    const kind = aliens[Math.floor(random() * aliens.length)]
    const { radius, health } = ALIENS[kind]
    const x = between(-half() + 1.5, half() - 1.5)

    // Tougher as the ship's own guns grow, though never as fast as they do.
    const scaled = Math.round(health * (1 + 0.4 * (state.level - 1)))

    addFoe(kind, { x, y: TOP + 1.5 }, { radius, health: scaled }, 0, -4)
  }

  const shootAt = (from: Point, angle: number, speed: number) => {
    state.foeShots.push({
      id: nextId++,
      x: from.x,
      y: from.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 0.22,
      counted: false
    })
  }

  const angleToShip = (from: Point) => Math.atan2(state.ship.y - from.y, state.ship.x - from.x)

  const fan = (from: Point, count: number, spread: number, speed: number) => {
    const aim = angleToShip(from)

    for (let i = 0; i < count; i++) shootAt(from, aim + (i - (count - 1) / 2) * spread, speed)
    events.push({ type: 'foeShot', x: from.x, y: from.y })
  }

  // ── The ship ───────────────────────────────────────────────────────────
  const moveShip = (dt: number, { steer, target }: Input) => {
    const { ship } = state
    const from = { x: ship.x, y: ship.y }

    if (ship.arriving > 0) {
      // From below the window, slowing down as it takes its place.
      ship.arriving = Math.max(0, ship.arriving - dt)
      ship.y = SHIP_HOME - 6 * (ship.arriving / ARRIVAL_SECONDS) ** 2
    } else if (target) {
      const dx = target.x - ship.x
      const dy = target.y - ship.y
      const distance = Math.hypot(dx, dy)

      // Eases in at the end, or it would tremble around the pointer.
      const reach = Math.min(distance, SHIP_SPEED.pointer * dt, distance * (1 - Math.exp(-22 * dt)))

      if (distance > 0.001) {
        ship.x += (dx / distance) * reach
        ship.y += (dy / distance) * reach
      }
    } else {
      const push = Math.max(1, Math.hypot(steer.x, steer.y)) // no faster diagonally

      ship.x += (steer.x / push) * SHIP_SPEED.keys * dt
      ship.y += (steer.y / push) * SHIP_SPEED.keys * dt
    }

    if (!ship.arriving) {
      ship.y = clamp(ship.y, -TOP + 0.9, TOP - 2)
      keepOffBoss()
    }

    ship.x = clamp(ship.x, -half() + ship.scale, half() - ship.scale)
    ship.vx = dt ? (ship.x - from.x) / dt : 0
    ship.vy = dt ? (ship.y - from.y) / dt : 0
    ship.safe = Math.max(0, ship.safe - dt)
  }

  /** A safe ship cannot be hit, but a boss is still solid: it slides along it. */
  const keepOffBoss = () => {
    const { ship, boss } = state

    if (!boss || !ship.safe) return
    const apart = boss.radius + 1.3 * ship.scale
    const dx = ship.x - boss.x
    const dy = ship.y - boss.y
    const distance = Math.hypot(dx, dy)

    if (distance >= apart) return
    const push = distance > 0.01 ? apart / distance : 0

    ship.x = clamp(boss.x + dx * push, -half() + ship.scale, half() - ship.scale)
    ship.y = push ? clamp(boss.y + dy * push, -TOP + 0.9, TOP - 2) : boss.y - apart

    // Pinned between the boss and an edge of the field: out below the boss.
    if (Math.hypot(ship.x - boss.x, ship.y - boss.y) < apart - 0.01) ship.y = boss.y - apart
  }

  const fireGuns = (dt: number) => {
    gunReload -= dt
    if (gunReload > 0 || state.phase === 'cleared' || state.ship.arriving) return
    const { every, barrels } = GUNS[state.firepower - 1]
    const { x, y, scale } = state.ship
    const muzzle = y + scale

    gunReload = every
    barrels.forEach(barrel =>
      state.shots.push({
        id: nextId++,
        x: x + barrel.x * scale * 1.25,
        y: muzzle,
        vx: Math.sin(barrel.angle) * SHOT_SPEED,
        vy: Math.cos(barrel.angle) * SHOT_SPEED,
        radius: 0.2
      })
    )
    events.push({ type: 'shot', x, y: muzzle })
  }

  const hitShip = () => {
    const { ship } = state

    state.lives--
    untouched = false
    state.foeShots = [] // a fair start for the next ship
    events.push({ type: 'shipHit', x: ship.x, y: ship.y, lives: state.lives })

    // The next ship flies in from below, whatever the last one ran into.
    ship.arriving = ARRIVAL_SECONDS
    ship.safe = ARRIVAL_SECONDS + SAFE_SECONDS
    ship.y = SHIP_HOME - 6

    if (state.lives === 0) {
      enter('over')
      state.shots = []
      events.push({ type: 'over' })
    }
  }

  // ── The others ─────────────────────────────────────────────────────────
  const moveAlien = (foe: Foe, dt: number) => {
    const { alienReload } = level()

    if (foe.kind === 'drifter') {
      foe.vy = -3
      foe.vx = Math.cos(foe.age * 1.7) * 4
    } else if (foe.kind === 'diver') {
      if (foe.age < 0.9) foe.vy = -4
      else if (foe.age < 1.6) {
        // It stops and takes aim. That pause is the visitor's warning.
        foe.vy = 0
        foe.vx = clamp((state.ship.x - foe.x) * 3, -5, 5)
        foe.lane = state.ship.x
      } else {
        foe.vy = Math.max(foe.vy - 34 * dt, -15)
        foe.vx = clamp((foe.lane - foe.x) * 1.5, -3, 3)
      }
    } else {
      const leaving = foe.age > 9

      foe.vy = leaving ? -5 : foe.y > 6.5 ? -4 : 0
      foe.vx = Math.cos(foe.age * 1.1) * 3.2
    }

    foe.x = clamp(foe.x, -half() + foe.radius, half() - foe.radius)
    if (!alienReload || foe.kind === 'diver' || foe.y < -2 || foe.y > TOP - 0.5) return
    foe.reload -= dt
    if (foe.reload > 0) return
    foe.reload = foe.kind === 'gunner' ? alienReload * 0.7 : alienReload
    fan(foe, foe.kind === 'gunner' && state.level > 3 ? 2 : 1, 0.22, 4.6 + state.level * 0.7)
  }

  const makeMove = (boss: Foe, move: BossMove, dt: number) => {
    const angry = boss.health < boss.maxHealth / 2
    const speed = 3.9 + state.level * 0.65

    boss.reload -= dt

    if (move === 'charge') {
      // Trembles for a moment, drops, and climbs back.
      const t = bossMove.clock

      if (t < 0.9) boss.vx = Math.sin(t * 60) * 3
      else if (t < 1.7) {
        if (t - dt < 0.9) events.push({ type: 'charge', x: boss.x, y: boss.y })
        boss.vx = 0
        boss.vy = -15
      } else boss.vy = boss.y < BOSS_HOME ? 6 : 0

      return
    }

    if (boss.reload > 0) return

    if (move === 'fan') {
      boss.reload = (angry ? 1.6 : 2.1) - state.level * 0.12
      fan(boss, state.level > 3 ? 5 : 3, 0.24, speed + 0.8)
    } else if (move === 'ring') {
      const count = state.level > 3 ? 14 : 11

      boss.reload = angry ? 1.35 : 1.8
      bossMove.turn += 0.29
      for (let i = 0; i < count; i++) shootAt(boss, bossMove.turn + (i / count) * Math.PI * 2, speed)
      events.push({ type: 'foeShot', x: boss.x, y: boss.y })
    } else {
      boss.reload = angry ? 0.13 : 0.17
      bossMove.turn += 0.37
      shootAt(boss, bossMove.turn, speed)
      shootAt(boss, bossMove.turn + Math.PI, speed)
      if (Math.round(bossMove.turn / 0.37) % 3 === 0) events.push({ type: 'foeShot', x: boss.x, y: boss.y })
    }
  }

  const moveBoss = (boss: Foe, dt: number) => {
    if (state.phase === 'warning') {
      boss.vx = 0
      boss.vy = (BOSS_HOME - boss.y) * 1.8

      return
    }

    const { moves } = level().boss
    const move = moves[bossMove.index % moves.length]
    const lasts = move === 'charge' ? 5 : move === 'spiral' ? 3 : 4.5
    const rests = move === 'spiral' ? 1.3 : 0.4

    boss.vy = (BOSS_HOME - boss.y) * 1.5
    boss.vx = Math.cos(boss.age * 0.8) * Math.max(0, half() - boss.radius - 0.3) * 0.55
    bossMove.clock += dt
    if (bossMove.clock < lasts) makeMove(boss, move, dt)

    if (bossMove.clock > lasts + rests) {
      bossMove = { ...bossMove, index: bossMove.index + 1, clock: 0 }
      boss.reload = 0.3
    }
  }

  const moveFoes = (dt: number) => {
    state.foes.forEach(foe => {
      foe.age += dt
      foe.struck += dt
      if (foe.kind === 'boss') moveBoss(foe, dt)
      else if (foe.kind in ALIENS) moveAlien(foe, dt)
      foe.x += foe.vx * dt
      foe.y += foe.vy * dt
      if (foe.kind === 'boss') foe.x = clamp(foe.x, -half() + foe.radius * 0.8, half() - foe.radius * 0.8)
    })
  }

  // ── What touches what ──────────────────────────────────────────────────
  const destroy = (foe: Foe) => {
    const { x, y, kind, radius } = foe

    if (kind === 'boss') {
      state.boss = null
      state.foes = []
      state.foeShots = []
      events.push({ type: 'bossDown', x, y, radius, level: state.level, points: award(POINTS.boss * state.level) })
      if (untouched) events.push({ type: 'untouched', points: award(POINTS.untouched * state.level) })

      if (state.firepower < GUNS.length) {
        state.firepower++
        events.push({ type: 'firepower', firepower: state.firepower })
      }

      enter('cleared')

      return
    }

    events.push({ type: 'destroyed', x, y, kind, radius, points: award(POINTS[kind]) })
    if (kind !== 'large') return
    events.push({ type: 'split', x, y })
    ;[-1, 0, 1].forEach(side =>
      addFoe('small', { x: x + side * 0.6, y }, METEORS.small, side * 3 + between(-0.6, 0.6), foe.vy - between(0, 2))
    )
  }

  const landShots = () => {
    const spent = new Set<number>()

    state.shots.forEach(shot => {
      const foe = state.foes.find(f => f.health > 0 && f.y - f.radius < TOP && touches(shot, f))

      if (!foe) return
      spent.add(shot.id)

      // A boss still on its way in shrugs shots off.
      if (foe.kind === 'boss' && state.phase !== 'boss') return
      foe.health--
      foe.struck = 0
      if (foe.health > 0) events.push({ type: 'struck', x: shot.x, y: shot.y, kind: foe.kind })
    })

    const fallen = state.foes.filter(foe => foe.health <= 0)

    state.shots = state.shots.filter(shot => !spent.has(shot.id))
    state.foes = state.foes.filter(foe => foe.health > 0)
    fallen.forEach(destroy)
  }

  /** How far something is from the ship's skin; below zero, it is through it. */
  const gapTo = ({ x, y, radius }: Threat) => {
    const { ship } = state

    return (
      HULL.reduce(
        (gap, part) =>
          Math.min(
            gap,
            Math.hypot(x - ship.x - part.x * ship.scale, y - ship.y - part.y * ship.scale) - part.radius * ship.scale
          ),
        Infinity
      ) - radius
    )
  }

  const testShip = () => {
    const { ship } = state

    if (ship.safe > 0 || state.phase === 'cleared') return
    const threats: Threat[] = [...state.foes, ...state.foeShots]
    const hit = threats.find(threat => gapTo(threat) < 0)

    if (hit) {
      const { boss } = state

      hitShip()

      // Whatever rammed the ship goes with it. A boss only takes damage.
      if (hit !== boss) state.foes = state.foes.filter(foe => foe !== hit)
      else if (state.phase === 'boss') {
        boss.health -= RAM_DAMAGE
        boss.struck = 0
        if (boss.health <= 0) destroy(boss)
      }

      return
    }

    threats.forEach(threat => {
      // Counted once it is on its way out, when the miss is certain.
      if (threat.counted || threat.y > ship.y || gapTo(threat) > CLOSE) return
      threat.counted = true
      events.push({ type: 'closeCall', x: ship.x, y: ship.y, points: award(POINTS.closeCall) })
    })
  }

  // ── The course of a level ──────────────────────────────────────────────
  const direct = (dt: number) => {
    const crowd = (AVERAGE_WIDTH / state.width) ** 0.6 // a wide field needs more to fill it

    if (state.phase === 'wave') {
      nextMeteor -= dt
      nextAlien -= dt

      if (nextMeteor <= 0) {
        addMeteor()
        nextMeteor = level().meteorEvery * crowd * between(0.6, 1.4)
      }

      if (nextAlien <= 0) {
        addAlien()
        nextAlien = level().alienEvery * crowd * between(0.7, 1.3)
      }

      if (state.clock < level().seconds) return
      const { radius, health } = level().boss

      enter('warning')
      const size = radius * fitTo(state.width)

      state.boss = addFoe('boss', { x: 0, y: TOP + size + 2 }, { radius: size, health }, 0, 0)
      bossMove = { index: 0, clock: 0, turn: 0 }
      events.push({ type: 'warning', level: state.level })
    } else if (state.phase === 'warning' && state.clock > WARNING_SECONDS) enter('boss')
    else if (state.phase === 'cleared' && state.clock > CLEARED_SECONDS) {
      if (state.level === LEVELS.length) {
        enter('won')
        state.shots = []
        events.push({ type: 'won', points: award(POINTS.life * state.lives) })

        return
      }

      state.level++
      untouched = true
      nextMeteor = 1
      nextAlien = 2.5
      enter('wave')
      events.push({ type: 'level', level: state.level })
    }
  }

  const travel = (body: Body, dt: number) => {
    body.x += body.vx * dt
    body.y += body.vy * dt
  }

  const inField = ({ x, y, radius }: Body) =>
    Math.abs(x) < half() + radius + 1 && y > -TOP - radius - 1 && y < TOP + radius + 1

  return {
    state,
    step(dt, input) {
      if (state.phase === 'over' || state.phase === 'won') return []
      events = []

      if (!announced) {
        announced = true
        events.push({ type: 'level', level: 1 })
      }

      state.clock += dt
      direct(dt)
      moveShip(dt, input)
      fireGuns(dt)
      moveFoes(dt)
      state.shots.forEach(shot => travel(shot, dt))
      state.foeShots.forEach(shot => travel(shot, dt))
      landShots()
      testShip()
      state.shots = state.shots.filter(inField)
      state.foeShots = state.foeShots.filter(inField)

      // Foes enter from far above, so only the other edges take them away.
      state.foes = state.foes.filter(
        foe => foe.kind === 'boss' || (foe.y > -TOP - foe.radius - 1 && Math.abs(foe.x) < half() + foe.radius + 2)
      )

      return events
    },
    setWidth(next) {
      state.width = clamp(next, FIELD_WIDTH.min, FIELD_WIDTH.max)
      state.ship.scale = shipScale(state.width)
    }
  }
}

function touches(a: Point & { radius: number }, b: Point & { radius: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y) < a.radius + b.radius
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}

/** mulberry32: small, quick and good enough for meteors. */
function createRandom(seed: number) {
  let a = seed >>> 0

  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
