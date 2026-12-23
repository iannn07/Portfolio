import type { Metadata } from 'next'

import Game from '@/components/game/Game'
import '@/css/game.css'

export const metadata: Metadata = {
  title: 'Out of Orbit, a small game by Pristian Budi Dharmawan',
  description:
    'A space shooter hidden behind the Sun: five levels through the life of the Milky Way, and three lives to see them all.'
}

export default function Page() {
  return (
    <main className='game'>
      <Game />
    </main>
  )
}
