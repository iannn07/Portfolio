import { createGame, FIELD_HEIGHT, type Game, type GameEvent, type Input } from '../engine'

const STEP = 1 / 60
const IDLE: Input = { steer: { x: 0, y: 0 }, target: null }

/** Looks a moment ahead and flies to where the least is coming, like a careful player. */
function dodge(game: Game): Input {
  const { ship, foes, foeShots, width } = game.state
  const threats = [...foes, ...foeShots]
  const prey = foes.filter(foe => foe.y > ship.y).sort((a, b) => a.y - b.y)[0]
  let best = { cost: Infinity, x: ship.x, y: ship.y }

  for (let a = 0; a < 17; a++) {
    const reach = a === 0 ? 0 : a < 9 ? 1.6 : 4
    const angle = (a / 8) * Math.PI * 2
    const x = Math.max(-width / 2 + 0.6, Math.min(width / 2 - 0.6, ship.x + Math.cos(angle) * reach))
    const y = Math.max(-FIELD_HEIGHT / 2 + 0.8, Math.min(0, ship.y + Math.sin(angle) * reach))
    let cost = Math.abs(y + 6.5) * 0.25 + Math.abs(x - (prey?.x ?? 0)) * 0.2

    for (const threat of threats) {
      for (let t = 0.05; t <= 0.9; t += 0.12) {
        const on = Math.min(1, (t * 16) / Math.max(reach, 0.01))
        const dx = threat.x + threat.vx * t - (ship.x + (x - ship.x) * on)
        const dy = threat.y + threat.vy * t - (ship.y + (y - ship.y) * on)
        const gap = Math.hypot(dx, dy) - threat.radius - 0.8 * ship.scale

        if (gap < 1.1) cost += (1.1 - gap) * 14 * (1.2 - t)
      }
    }

    if (cost < best.cost) best = { cost, x, y }
  }

  return { steer: { x: 0, y: 0 }, target: { x: best.x, y: best.y } }
}

export interface Flight {
  game: Game
  events: (GameEvent & { at: number })[]
  seconds: number
}

/** Plays until the end, or until told to stop. */
export function fly(options: {
  seed: number
  width?: number
  pilot?: 'careful' | 'casual' | 'parked'
  until?: (game: Game) => boolean
  limit?: number
}): Flight {
  const { seed, width = 14, pilot = 'careful', until, limit = 900 } = options
  const game = createGame({ seed, width })
  const events: Flight['events'] = []
  let input = IDLE
  let next = IDLE
  let shake = seed
  let seconds = 0

  for (let i = 0; seconds < limit; i++) {
    // Nobody reacts sixty times a second.
    if (pilot === 'careful' && i % 6 === 0) input = dodge(game)

    if (pilot === 'casual' && i % 15 === 0) {
      // A quarter of a second behind, and up to a ship's width off.
      input = next
      next = dodge(game)
      shake = (shake * 16807) % 2147483647
      next.target!.x += (shake / 2147483647 - 0.5) * 1.8
    }

    game.step(STEP, input).forEach(event => events.push({ ...event, at: seconds }))
    seconds += STEP
    if (game.state.phase === 'over' || game.state.phase === 'won' || until?.(game)) break
  }

  return { game, events, seconds }
}
