export type AlienKind = 'drifter' | 'diver' | 'gunner'
export type BossMove = 'fan' | 'ring' | 'spiral' | 'charge'

export interface Level {
  era: string // when, in the life of the Milky Way
  story: string // what is happening behind the fight
  accent: string
  seconds: number // of the wave, before the boss
  meteorEvery: number // seconds, on a field of average width
  meteorSpeed: [number, number]
  large: number // share of meteors that break apart
  alienEvery: number
  aliens: AlienKind[]
  alienReload: number // seconds between an alien's shots; 0 holds fire
  boss: { name: string; health: number; radius: number; moves: BossMove[] }
}

/**
 * One chapter of the galaxy's life per level; `galaxy.ts` draws them. The dates
 * are rounded, and astronomers still argue about them. Not about the last one.
 */
export const LEVELS: Level[] = [
  {
    era: '13.6 billion years ago',
    story: 'The first stars light up',
    accent: '#b9c7ff',
    seconds: 28,
    meteorEvery: 1.35,
    meteorSpeed: [3, 4.6],
    large: 0.08,
    alienEvery: 5.5,
    aliens: ['drifter'],
    alienReload: 0,
    boss: { name: 'The Scout', health: 36, radius: 2, moves: ['fan'] }
  },
  {
    era: '13 billion years ago',
    story: 'The cloud collapses into a disc',
    accent: '#ffb27a',
    seconds: 32,
    meteorEvery: 1,
    meteorSpeed: [3.8, 6.2],
    large: 0.14,
    alienEvery: 4.4,
    aliens: ['drifter', 'drifter', 'diver'],
    alienReload: 3.4,
    boss: { name: 'The Halo', health: 105, radius: 2.2, moves: ['ring'] }
  },
  {
    era: '10 billion years ago',
    story: 'A smaller galaxy crashes in',
    accent: '#7df0d0',
    seconds: 36,
    meteorEvery: 0.85,
    meteorSpeed: [4.6, 7.6],
    large: 0.2,
    alienEvery: 3.6,
    aliens: ['drifter', 'diver', 'gunner'],
    alienReload: 2.9,
    boss: { name: 'The Weaver', health: 210, radius: 2.4, moves: ['spiral'] }
  },
  {
    era: '8 billion years ago',
    story: 'The bar and the arms take shape',
    accent: '#c9a2ff',
    seconds: 38,
    meteorEvery: 0.7,
    meteorSpeed: [5.4, 9],
    large: 0.24,
    alienEvery: 2.7,
    aliens: ['diver', 'diver', 'gunner', 'drifter'],
    alienReload: 2.5,
    boss: { name: 'The Ram', health: 320, radius: 2.6, moves: ['fan', 'charge'] }
  },
  {
    era: 'Today',
    story: 'They have found us',
    accent: '#ff6a5a',
    seconds: 42,
    meteorEvery: 0.58,
    meteorSpeed: [6, 10.5],
    large: 0.28,
    alienEvery: 2.3,
    aliens: ['diver', 'gunner', 'gunner', 'drifter'],
    alienReload: 2.2,
    boss: { name: 'The Mothership', health: 520, radius: 3, moves: ['ring', 'fan', 'spiral', 'charge'] }
  }
]
