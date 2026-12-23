import { useEffect, useRef } from 'react'

import Link from 'next/link'

import type { Session, Snapshot } from '@/lib/game/session'

interface Props {
  session: Session | null // null until the game has loaded
  snapshot: Snapshot | null
  broken: boolean
}

const number = new Intl.NumberFormat('en')

/** What stands over the game while nobody is flying. */
export default function Card({ session, snapshot, broken }: Props) {
  const mainRef = useRef<HTMLButtonElement>(null)
  const screen = snapshot?.screen ?? 'ready'
  const loaded = session !== null

  // One press of Enter or Space starts, resumes or tries again.
  useEffect(() => {
    if (loaded) mainRef.current?.focus({ preventScroll: true })
  }, [loaded])

  const home = (
    <Link href='/home' className='btn'>
      Back to the portfolio
    </Link>
  )

  if (broken)
    return (
      <section className='game-card' aria-labelledby='card-title'>
        <h1 id='card-title'>Out of Orbit</h1>
        <p>This browser cannot draw the game, because it needs WebGL. The rest of the site works without it.</p>
        <div className='game-actions'>
          {/* It may only be gone for a moment, as when a phone was asleep. */}
          {session && (
            <button type='button' className='btn btn-main' onClick={session.retry}>
              Try again
            </button>
          )}
          {home}
        </div>
      </section>
    )

  if (screen === 'paused')
    return (
      <section className='game-card' aria-labelledby='card-title'>
        <h1 id='card-title'>Paused</h1>
        <p>Take your time. The meteors will wait.</p>
        <div className='game-actions'>
          <button ref={mainRef} type='button' className='btn btn-main' onClick={session?.resume}>
            Resume
          </button>
          <button type='button' className='btn' onClick={session?.start}>
            Start over
          </button>
          {home}
        </div>
      </section>
    )

  if (snapshot && (screen === 'over' || screen === 'won')) {
    const { score, best, record, level } = snapshot

    return (
      <section className='game-card' aria-labelledby='card-title'>
        <h1 id='card-title'>{screen === 'won' ? 'You made it' : 'Lost in space'}</h1>
        <p>
          {screen === 'won'
            ? '13.6 billion years of galaxy, and you saved it. The Mothership is scrap.'
            : `You got as far as level ${level} of 5.`}
        </p>
        <p id='card-score' className='game-score'>
          <b>{number.format(score)}</b>
          <span>{record ? 'Your best so far' : `Best ${number.format(best)}`}</span>
        </p>
        <div className='game-actions'>
          <button
            ref={mainRef}
            type='button'
            className='btn btn-main'
            aria-describedby='card-title card-score'
            onClick={session?.start}
          >
            {screen === 'won' ? 'Fly again' : 'Try again'}
          </button>
          {home}
        </div>
      </section>
    )
  }

  return (
    <section className='game-card' aria-labelledby='card-title'>
      <h1 id='card-title'>Out of Orbit</h1>
      <p>
        Watch the Milky Way being born, then defend it. Five levels, five bosses, three lives. Your ship fires by
        itself. All you have to do is not get hit.
      </p>
      <dl>
        <div data-for='touch'>
          <dt>Fly</dt>
          <dd>Drag anywhere</dd>
        </div>
        <div data-for='mouse'>
          <dt>Fly</dt>
          <dd>
            Mouse, arrow keys or{' '}
            <span>
              <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>
            </span>
          </dd>
        </div>
        <div data-for='mouse'>
          <dt>Pause, sound</dt>
          <dd>
            <kbd>P</kbd> and <kbd>M</kbd>
          </dd>
        </div>
        <div>
          <dt>Score more</dt>
          <dd>Let things pass close, and clear a level untouched</dd>
        </div>
      </dl>
      <div className='game-actions'>
        <button ref={mainRef} type='button' className='btn btn-main' disabled={!loaded} onClick={session?.start}>
          {loaded ? 'Launch' : 'Loading'}
        </button>
        {home}
      </div>
      <p className='game-credit'>
        Meteor surface:{' '}
        <a href='https://www.solarsystemscope.com/textures/' rel='noopener'>
          Solar System Scope
        </a>
        , CC BY 4.0
      </p>
    </section>
  )
}
