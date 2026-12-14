'use client'

import { PLANETS, type SectionId } from '@/constants/solarSystem'

// Pixel layout of the flat system: orbit radius, size, seconds per orbit, start offset.
const ORBITS: Record<
  SectionId,
  { r: number; size: number; seconds: number; start: number; bg: string }
> = {
  about: {
    r: 40,
    size: 14,
    seconds: 14,
    start: -2,
    bg: 'radial-gradient(circle at 36% 32%, #d6d2cc, #8f8a84 50%, #4a4642)',
  },
  work: {
    r: 60,
    size: 18,
    seconds: 20,
    start: -13,
    bg: 'radial-gradient(circle at 36% 32%, #f7e6c0, #d9b274 50%, #8a6a36)',
  },
  'what-i-do': {
    r: 82,
    size: 19,
    seconds: 27,
    start: -1,
    bg: 'radial-gradient(circle at 36% 32%, #9fd0f5, #2e6cb5 45%, #16386e)',
  },
  skills: {
    r: 104,
    size: 16,
    seconds: 35,
    start: -13,
    bg: 'radial-gradient(circle at 36% 30%, #f08a5d, #b5411a 52%, #5e1f07)',
  },
  organisation: {
    r: 130,
    size: 32,
    seconds: 48,
    start: -27,
    bg: 'linear-gradient(180deg, #C47035 0%, #EAB870 10%, #C47035 20%, #D49060 32%, #B86030 44%, #EECC88 54%, #C47035 64%, #D49060 74%, #B86030 84%, #EAB870 92%, #C47035 100%)',
  },
  education: {
    r: 156,
    size: 26,
    seconds: 64,
    start: -55,
    bg: 'radial-gradient(circle at 38% 30%, #F5EAC8 0%, #E8D09A 45%, #C09050 100%)',
  },
}

const SYSTEM = PLANETS.map((p) => ({ ...p, ...ORBITS[p.id] }))

interface Props {
  onOpen: (id: SectionId) => void
}

export default function OrbitalNav({ onOpen }: Props) {
  return (
    <div className="orbits">
      {/* Center anchor — all orbital elements are positioned relative to this */}
      <div className="orbits-center">
        {/* Sun */}
        <div
          style={{
            position: 'absolute',
            width: 28,
            height: 28,
            borderRadius: '50%',
            background:
              'radial-gradient(circle at 40% 35%, #FFF8E0 0%, #FFE066 40%, #FFC200 100%)',
            boxShadow:
              '0 0 28px 8px rgba(255,210,60,0.35), 0 0 60px 20px rgba(255,160,20,0.12)',
            left: -14,
            top: -14,
            zIndex: 5,
          }}
        />

        {/* Static orbit rings */}
        {SYSTEM.map((p) => (
          <div
            key={`ring-${p.id}`}
            style={{
              position: 'absolute',
              width: p.r * 2,
              height: p.r * 2,
              left: -p.r,
              top: -p.r,
              borderRadius: '50%',
              border: '1px solid var(--border)',
              pointerEvents: 'none',
            }}
          />
        ))}

        {/* Orbiting planets */}
        {SYSTEM.map((p) => (
          <div
            key={`orbit-${p.id}`}
            className="orbit"
            style={{
              animationDuration: `${p.seconds}s`,
              animationDelay: `${p.start}s`,
            }}
          >
            {/* Saturn rings — back half behind planet, front half in front, creating 3D wrap illusion */}
            {p.id === 'education' &&
              (() => {
                // SVG viewBox: 76×36, centered at planet. Each ellipse = one ring band.
                const ringLeft = p.r - 38
                const ringTop = -18
                const ringBands = (
                  <svg
                    width="76"
                    height="36"
                    viewBox="-38 -18 76 36"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    {/* C ring — faint inner band */}
                    <ellipse
                      cx="0"
                      cy="0"
                      rx="21"
                      ry="8.5"
                      fill="none"
                      stroke="rgba(192,168,96,0.38)"
                      strokeWidth="3.5"
                    />
                    {/* B ring — brightest, widest */}
                    <ellipse
                      cx="0"
                      cy="0"
                      rx="26"
                      ry="10.5"
                      fill="none"
                      stroke="rgba(240,224,160,0.9)"
                      strokeWidth="7.5"
                    />
                    {/* Cassini Division — dark gap */}
                    <ellipse
                      cx="0"
                      cy="0"
                      rx="29.5"
                      ry="12"
                      fill="none"
                      stroke="rgba(4,2,1,0.92)"
                      strokeWidth="2"
                    />
                    {/* A ring — second band */}
                    <ellipse
                      cx="0"
                      cy="0"
                      rx="34"
                      ry="13.8"
                      fill="none"
                      stroke="rgba(216,192,128,0.72)"
                      strokeWidth="6"
                    />
                  </svg>
                )
                return (
                  <>
                    {/* Back half — bottom arcs pass behind planet, rotated for diagonal */}
                    <div
                      style={{
                        position: 'absolute',
                        left: ringLeft,
                        top: ringTop,
                        width: 76,
                        height: 36,
                        clipPath: 'inset(50% 0 0 0)',
                        pointerEvents: 'none',
                        zIndex: 1,
                        transform: 'rotate(-25deg)',
                      }}
                    >
                      {ringBands}
                    </div>
                    {/* Front half — top arcs pass in front of planet, same diagonal rotation */}
                    <div
                      style={{
                        position: 'absolute',
                        left: ringLeft,
                        top: ringTop,
                        width: 76,
                        height: 36,
                        clipPath: 'inset(0 0 50% 0)',
                        pointerEvents: 'none',
                        zIndex: 3,
                        transform: 'rotate(-25deg)',
                      }}
                    >
                      {ringBands}
                    </div>
                  </>
                )
              })()}

            <button
              onClick={() => onOpen(p.id)}
              type="button"
              className="orbit-planet"
              aria-label={`Open ${p.section}: ${p.teaser}`}
              title={p.section}
              style={{
                left: p.r - p.size / 2,
                top: -p.size / 2,
                width: p.size,
                height: p.size,
                background: p.bg,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
