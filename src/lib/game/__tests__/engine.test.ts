import { describe, expect, it } from 'vitest'

import { createGame, FIELD_HEIGHT, type Input } from '../engine'

import { fly } from './pilot'

const still: Input = { steer: { x: 0, y: 0 }, target: null }
const PHONE = 9.5
const DESKTOP = 28

const run = (game: ReturnType<typeof createGame>, seconds: number, input: Input) =>
  Array.from({ length: Math.round(seconds * 60) }, () => game.step(1 / 60, input)).flat()

describe('the ship', () => {
  it('fires by itself', () => {
    const events = run(createGame({ seed: 1, width: 14 }), 1, still)

    expect(events.filter(e => e.type === 'shot').length).toBeGreaterThan(3)
  })

  it('goes where it is pointed, or where the keys push it', () => {
    const game = createGame({ seed: 1, width: 14 })

    run(game, 1, { steer: { x: 0, y: 0 }, target: { x: 4, y: -3 } })
    expect(game.state.ship.x).toBeCloseTo(4, 1)
    expect(game.state.ship.y).toBeCloseTo(-3, 1)
    run(game, 0.2, { steer: { x: -1, y: 0 }, target: null })
    expect(game.state.ship.x).toBeLessThan(3)
  })

  it('cannot leave the field, even when the window shrinks', () => {
    const game = createGame({ seed: 1, width: 28 })

    run(game, 2, { steer: { x: 0, y: 0 }, target: { x: 99, y: -99 } })
    expect(game.state.ship.x).toBeLessThan(14)
    expect(game.state.ship.y).toBeGreaterThan(-FIELD_HEIGHT / 2)
    game.setWidth(PHONE)
    run(game, 0.1, still)
    expect(game.state.ship.x).toBeLessThan(PHONE / 2)
  })
})

describe('what counts as a hit', () => {
  // A meteor that hangs still, so that only its place matters.
  const meteorAt = (x: number, y: number) => {
    const game = createGame({ seed: 1, width: 14 })

    run(game, 0.1, still)
    const { ship, foes } = game.state

    foes.push({
      id: 9999,
      kind: 'small',
      x: ship.x + x * ship.scale,
      y: ship.y + y * ship.scale,
      vx: 0,
      vy: 0,
      radius: 0.1,
      health: 99,
      maxHealth: 99,
      age: 0,
      reload: 9,
      struck: 9,
      lane: 0,
      counted: false
    })

    return run(game, 0.02, still).some(e => e.type === 'shipHit')
  }

  // In the ship's own measures: 1.36 out to each wing tip, 1.5 up to the nose.
  it.each([
    ['the nose', 0, 1.3],
    ['the body', 0, 0],
    ['the left wing', -0.8, -0.55],
    ['the right wing', 0.8, -0.55],
    ['a wing tip', 1.2, -0.78]
  ])('%s does', (_, x, y) => expect(meteorAt(x, y)).toBe(true))

  it.each([
    ['past a wing tip', 1.75, -0.7],
    ['beside the nose', 0.6, 0.9],
    ['behind the engines', 0, -1.7]
  ])('%s does not', (_, x, y) => expect(meteorAt(x, y)).toBe(false))
})

describe('ramming a boss', () => {
  const ram = () => {
    const game = createGame({ seed: 1, width: 14 })

    run(game, 1, still)
    game.state.clock = 999 // skip to the boss
    game.state.foes = []
    run(game, 4, { steer: { x: 0, y: 0 }, target: { x: 0, y: -8 } })
    const { boss } = game.state
    const before = boss!.health
    const hits: number[] = []

    for (let i = 0; i < 60 * 3; i++) {
      const at = { steer: { x: 0, y: 0 }, target: { x: boss!.x, y: boss!.y } }

      game.state.foeShots = [] // the boss itself, not what it fires

      if (game.step(1 / 60, at).some(e => e.type === 'shipHit')) hits.push(i)
      if (hits.length) break
    }

    return { game, boss: boss!, before, at: { x: boss!.x, y: boss!.y } }
  }

  it('costs the ship, and hurts the boss too', () => {
    const { game, boss, before } = ram()

    expect(game.state.lives).toBe(2)
    expect(before - boss.health).toBeGreaterThanOrEqual(10)
  })

  it('brings the next ship in from below, out of the wreck', () => {
    const { game } = ram()

    expect(game.state.ship.y).toBeLessThan(-FIELD_HEIGHT / 2)
    run(game, 0.3, { steer: { x: 0, y: 0 }, target: { x: 5, y: 5 } })
    expect(game.state.ship.y).toBeLessThan(-5) // still arriving, whatever the pointer says
    run(game, 0.8, { steer: { x: 0, y: 0 }, target: { x: 5, y: -4 } })
    expect(game.state.ship.x).toBeGreaterThan(2)
  })

  it.each([
    ['at it', 0],
    ['over it, against the top edge', 6]
  ])('never leaves a safe ship inside the boss, steered %s', (_, above) => {
    const { game, boss } = ram()

    boss.radius = 3 // the largest there is

    for (let i = 0; i < 60 * 2; i++) {
      game.step(1 / 60, { steer: { x: 0, y: 0 }, target: { x: boss.x, y: boss.y + above } })
      const { ship } = game.state

      if (ship.safe > 0) expect(Math.hypot(ship.x - boss.x, ship.y - boss.y)).toBeGreaterThan(boss.radius)
    }
  })
})

describe('lives', () => {
  const { game, events } = fly({ seed: 3, pilot: 'parked' })
  const hits = events.filter(e => e.type === 'shipHit')

  it('end the game after three hits', () => {
    expect(game.state.phase).toBe('over')
    expect(game.state.lives).toBe(0)
    expect(hits).toHaveLength(3)
  })

  it('leave two safe seconds after each hit', () => {
    hits.slice(1).forEach((hit, i) => expect(hit.at - hits[i].at).toBeGreaterThanOrEqual(1.99))
  })

  it('stop the game: nothing moves or scores afterwards', () => {
    const { score } = game.state

    expect(run(game, 2, still)).toEqual([])
    expect(game.state.score).toBe(score)
  })
})

describe('a whole game', () => {
  const { game, events } = fly({ seed: 7 })
  const of = <T extends (typeof events)[number]['type']>(type: T) => events.filter(e => e.type === type)

  it('has five levels, each closed by a boss', () => {
    expect(game.state.phase).toBe('won')
    expect(of('level').map(e => e.type === 'level' && e.level)).toEqual([1, 2, 3, 4, 5])
    expect(of('bossDown')).toHaveLength(5)
  })

  it('raises firepower by one per boss, and by nothing else', () => {
    const raised = of('firepower')

    expect(raised.map(e => e.type === 'firepower' && e.firepower)).toEqual([2, 3, 4, 5])
    expect(raised.map(e => e.at)).toEqual(
      of('bossDown')
        .slice(0, 4)
        .map(e => e.at)
    )
  })

  it('adds up the score from what was reported', () => {
    const points = events.reduce((sum, e) => sum + ('points' in e ? e.points : 0), 0)

    expect(game.state.score).toBe(points)
    expect(points).toBeGreaterThan(10_000)
  })

  it('rewards close calls', () => {
    expect(of('closeCall').length).toBeGreaterThan(0)
  })

  it('breaks large meteors into small ones', () => {
    expect(of('split').length).toBeGreaterThan(0)
  })
})

describe('difficulty', () => {
  it('replays the same game from the same seed', () => {
    const once = fly({ seed: 11, limit: 60 })
    const again = fly({ seed: 11, limit: 60 })

    expect(again.game.state.score).toBe(once.game.state.score)
    expect(again.events.length).toBe(once.events.length)
  })

  it.each([
    ['a phone', PHONE],
    ['a wide screen', DESKTOP]
  ])('can be finished with care on %s', (_, width) => {
    const wins = [1, 2, 3, 4, 5, 6].filter(seed => fly({ seed, width }).game.state.phase === 'won')

    expect(wins.length).toBeGreaterThanOrEqual(3)
  })

  it.each([
    ['a phone', PHONE],
    ['a wide screen', DESKTOP]
  ])('takes a casual player to level 2 or 3 on %s', (_, width) => {
    const levels = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
      .map(seed => fly({ seed, width, pilot: 'casual' }).game.state.level)
      .sort()

    expect(levels[5]).toBeGreaterThanOrEqual(2) // the median
    expect(levels[5]).toBeLessThanOrEqual(4)
  })

  it('does not let a parked ship past level 2', () => {
    const levels = [1, 2, 3, 4, 5, 6].map(seed => fly({ seed, pilot: 'parked' }).game.state.level)

    expect(Math.max(...levels)).toBeLessThanOrEqual(2)
  })

  it('fits a coffee break', () => {
    const { seconds } = fly({ seed: 7 })

    expect(seconds).toBeGreaterThan(180)
    expect(seconds).toBeLessThan(480)
  })
})
