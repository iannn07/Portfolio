import { createGame, LIVES, type Game, type GameEvent, type Input } from './engine'
import { LEVELS } from './levels'
import { createSound } from './sound'
import { createGameView, type GameView } from './view'

export type Screen = 'ready' | 'playing' | 'paused' | 'over' | 'won'

/** All that the page needs to know. */
export interface Snapshot {
  screen: Screen
  score: number
  best: number
  record: boolean // this game beat the best score
  level: number
  lives: number
  firepower: number
  boss: { name: string; health: number } | null // health from 1 down to 0
  banner: { id: number; title: string; text: string; alarm?: boolean } | null
  muted: boolean
  broken: boolean // there is no WebGL to draw with
}

export interface Session {
  start: () => void
  pause: () => void
  resume: () => void
  toggleSound: () => void

  /** Asks for WebGL again after it went away. */
  retry: () => void
  dispose: () => void
}

interface Options {
  stage: HTMLElement
  popups: HTMLElement // takes the small numbers that rise from the ship
  onChange: (snapshot: Snapshot) => void
  seed?: number
  createView?: typeof createGameView
  createSound?: typeof createSound
}

const BEST = 'out-of-orbit:best'
const MUTED = 'out-of-orbit:muted'
const LONGEST_STEP = 1 / 30 // a slower frame is played as several steps
const THUMB_GAIN = 1.35 // the ship moves further than the thumb
const BANNER_SECONDS = 2.4 // as long as its animation
const END_DELAY = 1.3 // seconds, to see what happened

const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
  a: [-1, 0],
  d: [1, 0],
  w: [0, 1],
  s: [0, -1]
}

const number = new Intl.NumberFormat('en')

/** Runs the game: the clock, the controls, the sound and the best score. */
export function createSession(options: Options): Session {
  const { stage, popups, onChange } = options
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const sound = (options.createSound ?? createSound)()
  let view: GameView | null = null
  let game: Game
  let last = 0
  let raf = 0
  let bannerId = 0
  let slowUntil = 0 // the clock drags for a moment after something big
  let endsAt = Infinity
  let clock = 0
  let bannerEnds = Infinity

  let snapshot: Snapshot = {
    screen: 'ready',
    score: 0,
    best: Number(read(BEST)) || 0,
    record: false,
    level: 1,
    lives: LIVES,
    firepower: 1,
    boss: null,
    banner: null,
    muted: read(MUTED) === 'yes',
    broken: false
  }

  const change = (next: Partial<Snapshot>) => {
    const keys = Object.keys(next) as (keyof Snapshot)[]

    if (keys.every(key => snapshot[key] === next[key])) return
    snapshot = { ...snapshot, ...next }
    onChange(snapshot)
  }

  const announce = (title: string, text: string, alarm = false) => {
    bannerEnds = clock + BANNER_SECONDS
    change({ banner: { id: ++bannerId, title, text, alarm } })
  }

  const popup = (text: string, x: number, y: number) => {
    if (!view || popups.childElementCount > 6) return
    const at = view.toScreen(x, y)
    const label = document.createElement('span')

    label.textContent = text
    label.style.left = `${at.x}px`
    label.style.top = `${at.y}px`
    popups.append(label)
    setTimeout(() => label.remove(), 900)
  }

  // ── View ───────────────────────────────────────────────────────────────
  const openView = () => {
    view = (options.createView ?? createGameView)({
      mount: stage,
      still,
      onResize: () => {
        if (view) game?.setWidth(view.fieldWidth)
      },

      // The game itself is safe in the engine, so only the picture is redrawn.
      onLost: () => {
        pause()
        view?.dispose()
        view = null
        reopenView(3)
      }
    })
    game?.setWidth(view.fieldWidth)
  }

  let disposed = false

  const openAgain = () => {
    if (disposed) return false

    try {
      openView()
      change({ broken: false })

      return true
    } catch {
      return false
    }
  }

  const reopenView = (tries: number) => {
    setTimeout(() => {
      if (disposed || view || openAgain()) return
      if (tries > 1) reopenView(tries - 1)
      else change({ broken: true })
    }, 500)
  }

  // ── Controls ───────────────────────────────────────────────────────────
  const held = new Set<string>()
  let target: Input['target'] = null
  let thumb: {
    id: number
    from: { x: number; y: number }
    at: { x: number; y: number } // where it is now
    ship: { x: number; y: number }
  } | null = null

  const input = (): Input => {
    const steer = { x: 0, y: 0 }

    held.forEach(key => {
      steer.x += KEYS[key][0]
      steer.y += KEYS[key][1]
    })

    return { steer, target }
  }

  const letGo = () => {
    held.clear()
    thumb = null
    target = null
  }

  const onPointerDown = (e: PointerEvent) => {
    if (!view || e.pointerType === 'mouse' || thumb) return
    const { x, y } = game.state.ship

    const at = view.toField(e.clientX, e.clientY)

    thumb = { id: e.pointerId, from: at, at, ship: { x, y } }
  }

  const onPointerMove = (e: PointerEvent) => {
    if (!view || snapshot.screen !== 'playing') return
    const at = view.toField(e.clientX, e.clientY)

    if (e.pointerType === 'mouse') target = at
    else if (thumb?.id === e.pointerId) {
      thumb.at = at
      target = {
        x: thumb.ship.x + (at.x - thumb.from.x) * THUMB_GAIN,
        y: thumb.ship.y + (at.y - thumb.from.y) * THUMB_GAIN
      }
    }
  }

  /** A new ship starts the drag afresh, from wherever the thumb is by then. */
  const holdThumb = () => {
    const { x, y, arriving } = game.state.ship

    if (!thumb || !arriving) return
    thumb.from = thumb.at
    thumb.ship = { x, y }
    target = null
  }

  const onPointerUp = (e: PointerEvent) => {
    if (thumb?.id !== e.pointerId) return
    thumb = null
    target = null
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const key = nameOf(e)

    if (key === 'm' && !e.repeat) toggleSound()

    if ((key === 'p' || key === 'Escape') && !e.repeat) {
      if (snapshot.screen === 'playing') pause()
      else if (snapshot.screen === 'paused') resume()
    }

    if (snapshot.screen !== 'playing' || !(key in KEYS)) return
    e.preventDefault()
    held.add(key)
    target = null // until the mouse moves again
  }

  const onKeyUp = (e: KeyboardEvent) => {
    held.delete(nameOf(e))
  }

  const onAway = () => pause()

  const onVisibility = () => {
    if (document.hidden) pause()
    else if (!view) openAgain()
  }

  // ── Course of the game ─────────────────────────────────────────────────
  const music = () => {
    const { level, phase } = game.state

    sound.music({ level, boss: phase === 'warning' || phase === 'boss' })
  }

  const tell = (event: GameEvent) => {
    sound.play(event)

    switch (event.type) {
      case 'level':
        announce(`Level ${event.level}`, `${LEVELS[event.level - 1].era}. ${LEVELS[event.level - 1].story}`)
        music()
        break
      case 'warning':
        announce(LEVELS[event.level - 1].boss.name, 'Something big is coming', true)
        music()
        break
      case 'shipHit':
        if (!still) slowUntil = clock + 0.35
        break
      case 'closeCall':
        popup(`Close call +${event.points}`, event.x, event.y + 1.2)
        break
      case 'bossDown':
        if (!still) slowUntil = clock + 1.1
        sound.music(null)
        break
      case 'untouched':
        popup(`Untouched +${number.format(event.points)}`, 0, 0)
        break
      case 'firepower':
        announce(`Firepower ${event.firepower}`, 'Your ship levels up')
        break
      case 'over':
      case 'won':
        endsAt = clock + (event.type === 'over' ? END_DELAY : 0.2)
        sound.music(null)
        break
    }
  }

  const report = () => {
    const { score, level, lives, firepower, boss } = game.state
    const health = boss ? Math.ceil((boss.health / boss.maxHealth) * 100) / 100 : null

    change({ score, level, lives, firepower })
    if (health === null) change({ boss: null })
    else if (snapshot.boss?.health !== health) change({ boss: { name: LEVELS[level - 1].boss.name, health } })
  }

  /** Also when the visitor gives up: a best score is a best score. */
  const keepBest = () => {
    const { score } = game.state
    const record = score > snapshot.best

    if (record) {
      write(BEST, String(score))
      change({ best: score })
    }

    return record
  }

  const finish = () => {
    endsAt = Infinity
    letGo()
    change({ record: keepBest(), screen: game.state.phase === 'won' ? 'won' : 'over', banner: null })
  }

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    const real = last ? Math.min((now - last) / 1000, 0.1) : 0
    const events: GameEvent[] = []

    last = now
    clock += snapshot.screen === 'paused' ? 0 : real
    const dt = real * (clock < slowUntil ? 0.3 : 1)

    if (snapshot.screen === 'playing') {
      const steps = Math.max(1, Math.ceil(dt / LONGEST_STEP))

      for (let i = 0; i < steps; i++) {
        events.push(...game.step(dt / steps, input()))
        holdThumb()
      }

      events.forEach(tell)
      report()
      if (clock >= bannerEnds) change({ banner: null })
      if (clock >= endsAt) finish()
    }

    view?.draw(game.state, events, snapshot.screen === 'paused' ? 0 : dt)
  }

  const newGame = () => {
    game = createGame({
      seed: options.seed ?? Math.floor(Math.random() * 2 ** 31),
      width: view?.fieldWidth ?? 14
    })
  }

  function start() {
    if (!view && !openAgain()) return
    keepBest()
    newGame()
    view?.reset()
    letGo()
    endsAt = Infinity
    slowUntil = 0
    sound.resume()
    change({ screen: 'playing', record: false, banner: null })
    report()
    music()
  }

  function pause() {
    if (snapshot.screen !== 'playing') return
    letGo()
    sound.suspend()
    change({ screen: 'paused' })
  }

  function resume() {
    if (snapshot.screen !== 'paused' || (!view && !openAgain())) return
    sound.resume()
    change({ screen: 'playing' })
  }

  function toggleSound() {
    const muted = !snapshot.muted

    sound.mute(muted)
    write(MUTED, muted ? 'yes' : 'no')
    change({ muted })
  }

  newGame()

  try {
    openView()
  } catch (error) {
    sound.dispose()
    throw error
  }

  sound.mute(snapshot.muted)
  onChange(snapshot)
  raf = requestAnimationFrame(tick)
  stage.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onAway)
  document.addEventListener('visibilitychange', onVisibility)

  return {
    start,
    pause,
    resume,
    toggleSound,
    retry: openAgain,
    dispose() {
      disposed = true
      keepBest()
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointerMove)
      stage.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onAway)
      document.removeEventListener('visibilitychange', onVisibility)
      view?.dispose()
      sound.dispose()
    }
  }
}

const nameOf = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key)

/** Private windows may refuse storage. The game does not need it. */
function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Not kept, then.
  }
}
