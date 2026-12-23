import type { Snapshot } from '@/lib/game/session'
import { LIVES } from '@/lib/game/engine'

interface Props {
  snapshot: Snapshot
  onPause: () => void
  onToggleSound: () => void
}

const number = new Intl.NumberFormat('en')

export default function Hud({ snapshot, onPause, onToggleSound }: Props) {
  const { score, best, level, lives, firepower, boss, banner, muted, screen } = snapshot

  return (
    <>
      <div className='hud'>
        <div className='hud-score'>
          <b>{number.format(score)}</b>
          <span>
            Level {level} of 5, firepower {firepower}
          </span>
          {best > 0 && <span>Best {number.format(best)}</span>}
        </div>
        <div className='hud-side'>
          <span className='hud-lives' role='img' aria-label={`${lives} of ${LIVES} lives left`}>
            {Array.from({ length: LIVES }, (_, i) => (
              <svg key={i} viewBox='0 0 20 20' data-lost={i >= lives ? '' : undefined} aria-hidden='true'>
                <path d='M10 1.5 12.4 9l6 5.2v2.3L12 14.7l-2 3.8-2-3.8-6.4 1.8v-2.3l6-5.2z' />
              </svg>
            ))}
          </span>
          <button
            type='button'
            className='hud-button'
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            onClick={onToggleSound}
          >
            <svg viewBox='0 0 20 20' aria-hidden='true'>
              <path d='M3 7.5h3L10.5 4v12L6 12.5H3z' />
              {muted ? <path d='m13.5 8 4 4m0-4-4 4' /> : <path d='M13.5 7.5a4 4 0 0 1 0 5M15.5 5.5a7 7 0 0 1 0 9' />}
            </svg>
          </button>
          {screen === 'playing' && (
            <button type='button' className='hud-button' aria-label='Pause' onClick={onPause}>
              <svg viewBox='0 0 20 20' aria-hidden='true'>
                <path d='M7 4.5v11M13 4.5v11' />
              </svg>
            </button>
          )}
        </div>
      </div>

      {boss && (
        <div className='boss-bar'>
          <span>{boss.name}</span>
          <div
            role='progressbar'
            aria-label={`${boss.name}, health`}
            aria-valuenow={Math.round(boss.health * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <i style={{ transform: `scaleX(${boss.health})` }} />
          </div>
        </div>
      )}

      {banner && screen === 'playing' && (
        <div key={banner.id} className='game-banner' data-alarm={banner.alarm ? '' : undefined} aria-hidden='true'>
          <b>{banner.title}</b>
          <span>{banner.text}</span>
        </div>
      )}
    </>
  )
}
