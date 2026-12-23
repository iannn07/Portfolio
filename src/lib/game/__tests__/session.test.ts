import { fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createSession, type Session, type Snapshot } from '../session'
import type { Sound } from '../sound'
import type { GameView } from '../view'

// Graphics and sound need a real browser. Here 1 unit of the field is 10 pixels.
const drawn: { x: number; y: number }[] = []

let lose = () => {} // takes WebGL away
let works = true

const view = ({ onLost }: { onLost: () => void }): GameView => {
  if (!works) throw new Error('no WebGL')
  lose = onLost

  return {
    fieldWidth: 14,
    draw: ({ ship }) => {
      drawn.push({ x: ship.x, y: ship.y })
    },
    toField: (x, y) => ({ x: x / 10, y: -y / 10 }),
    toScreen: (x, y) => ({ x: x * 10, y: -y * 10 }),
    reset: vi.fn(),
    dispose: vi.fn()
  }
}

const sound: Sound = {
  play: vi.fn(),
  music: vi.fn(),
  mute: vi.fn(),
  resume: vi.fn(),
  suspend: vi.fn(),
  dispose: vi.fn()
}

let stage: HTMLElement
let session: Session
let now: Snapshot

const seconds = (n: number) => vi.advanceTimersByTime(n * 1000)
const ship = () => drawn[drawn.length - 1]

const point = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', x: number, y: number, pointerType = 'mouse') =>
  fireEvent[type](stage, { clientX: x, clientY: y, pointerType, pointerId: 1 })

const open = () => {
  session = createSession({
    stage,
    popups: document.createElement('div'),
    seed: 3,
    createView: view,
    createSound: () => sound,
    onChange: snapshot => {
      now = snapshot
    }
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  works = true
  drawn.length = 0
  stage = document.createElement('div')
  document.body.append(stage)
  open()
})
afterEach(() => {
  session.dispose()
  stage.remove()
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('a session', () => {
  it('waits for the visitor, then starts with sound', () => {
    seconds(2)
    expect(now.screen).toBe('ready')
    expect(now.score).toBe(0)
    session.start()
    expect(now).toMatchObject({ screen: 'playing', level: 1, lives: 3, firepower: 1 })
    expect(sound.resume).toHaveBeenCalled()
    expect(sound.music).toHaveBeenLastCalledWith({ level: 1, boss: false })
  })

  it('stands still while paused', () => {
    session.start()
    seconds(3)
    fireEvent.keyDown(window, { key: 'p' })
    expect(now.screen).toBe('paused')
    expect(sound.suspend).toHaveBeenCalled()
    point('pointerMove', 60, 60)
    const before = ship()

    seconds(2)
    expect(ship()).toEqual(before)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(now.screen).toBe('playing')
  })

  it('pauses by itself when the visitor looks away', () => {
    session.start()
    fireEvent(window, new Event('blur'))
    expect(now.screen).toBe('paused')
  })

  it('ends, and remembers the best score', () => {
    session.start()
    seconds(80)
    expect(now.screen).toBe('over')
    expect(now.lives).toBe(0)
    expect(now.best).toBe(now.score)
    expect(now.record).toBe(true)
    const { best } = now

    session.dispose()
    open()
    seconds(0.1)
    expect(now.best).toBe(best)
  })

  it('starts afresh after the end', () => {
    session.start()
    seconds(80)
    session.start()
    expect(now).toMatchObject({ screen: 'playing', lives: 3, score: 0, record: false })
  })

  it('keeps a best score even when the game is abandoned', () => {
    session.start()
    point('pointerMove', 0, 65)
    seconds(12)
    const { score } = now

    expect(score).toBeGreaterThan(0)
    session.pause()
    session.start()
    expect(now.best).toBe(score)
  })

  it('takes its announcements down, so that a pause does not replay them', () => {
    session.start()
    seconds(0.1)
    expect(now.banner?.title).toBe('Level 1')
    seconds(3)
    expect(now.banner).toBeNull()
  })

  it('pauses while WebGL is away, and carries on when it is back', () => {
    session.start()
    seconds(1)
    lose()
    expect(now.screen).toBe('paused')
    seconds(1)
    session.resume()
    expect(now).toMatchObject({ screen: 'playing', broken: false })
  })

  it('says so when WebGL stays away, and never plays unseen', () => {
    session.start()
    seconds(1)
    works = false
    lose()
    seconds(3)
    expect(now.broken).toBe(true)
    session.resume()
    expect(now.screen).toBe('paused')
    session.retry()
    expect(now.broken).toBe(true)
    works = true
    session.retry()
    expect(now.broken).toBe(false)
  })

  it('remembers that it was muted', () => {
    fireEvent.keyDown(window, { key: 'm' })
    expect(now.muted).toBe(true)
    expect(sound.mute).toHaveBeenLastCalledWith(true)
    session.dispose()
    open()
    expect(now.muted).toBe(true)
  })
})

describe('steering', () => {
  beforeEach(() => session.start())

  it('follows the mouse', () => {
    point('pointerMove', 30, 40)
    seconds(1)
    expect(ship().x).toBeCloseTo(3, 1)
    expect(ship().y).toBeCloseTo(-4, 1)
  })

  it('moves as the thumb moves, without jumping under it', () => {
    const start = ship() ?? { x: 0, y: -6.5 }

    point('pointerDown', 50, -20, 'touch')
    seconds(0.5)
    expect(ship().x).toBeCloseTo(start.x, 1)
    point('pointerMove', 30, -20, 'touch')
    seconds(0.5)
    expect(ship().x).toBeLessThan(start.x - 1.9)
    point('pointerUp', 30, -20, 'touch')
    const after = ship().x

    seconds(0.5)
    expect(ship().x).toBeCloseTo(after, 1)
  })

  it('starts a drag from the new ship, not from where it flew in', () => {
    while (now.lives === 3) seconds(0.05)
    point('pointerDown', 0, 0, 'touch') // while it is still arriving
    seconds(1.2)
    const { x, y } = ship()

    expect(y).toBeCloseTo(-6.5, 1)
    point('pointerMove', 0, -20, 'touch') // two units up
    seconds(0.5)
    expect(ship().x).toBeCloseTo(x, 1)
    expect(ship().y).toBeGreaterThan(y + 2)
  })

  it('obeys the keys, even with a mouse at rest', () => {
    point('pointerMove', 0, 60)
    seconds(0.5)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    seconds(0.3)
    fireEvent.keyUp(window, { key: 'ArrowRight' })
    expect(ship().x).toBeGreaterThan(2)
    const { x } = ship()

    seconds(0.3)
    expect(ship().x).toBeCloseTo(x, 1)
  })

  it('leaves browser shortcuts alone', () => {
    const { x } = ship() ?? { x: 0 }

    fireEvent.keyDown(window, { key: 'd', ctrlKey: true })
    seconds(0.3)
    expect(ship().x).toBeCloseTo(x, 1)
  })
})
