import type { GameEvent } from './engine'

/**
 * Every sound is made on the spot with Web Audio, so there is nothing to
 * download. Browsers only allow it after a press: call `resume` from one.
 */
export interface Sound {
  play: (event: GameEvent) => void

  /** The score behind the fight; null fades it out. */
  music: (mood: { level: number; boss: boolean } | null) => void
  mute: (muted: boolean) => void
  resume: () => void
  suspend: () => void
  dispose: () => void
}

const SILENCE: Sound = {
  play() {},
  music() {},
  mute() {},
  resume() {},
  suspend() {},
  dispose() {}
}

const VOLUME = 0.55
const MUSIC_VOLUME = 0.32
const LOOKAHEAD = 0.18 // seconds of music planned ahead, so that a busy page never skips

// Four bars in A minor, as steps from A. A boss gets a darker pair.
const CHORDS = [
  [0, 3, 7],
  [-4, 0, 3],
  [3, 7, 10],
  [-2, 2, 5]
]

const BOSS_CHORDS = [
  [0, 3, 6],
  [1, 4, 8],
  [0, 3, 6],
  [-1, 2, 6]
]

const ARPEGGIO = [0, 1, 2, 1, 0, 2, 1, 2]
const noteOf = (steps: number, base = 220) => base * 2 ** (steps / 12)

export function createSound(): Sound {
  if (typeof AudioContext === 'undefined') return SILENCE

  const audio = new AudioContext()
  const master = audio.createGain()
  const limiter = audio.createDynamicsCompressor()
  const score = audio.createGain()

  master.gain.value = VOLUME
  score.gain.value = 0
  score.connect(master)
  master.connect(limiter)
  limiter.connect(audio.destination)

  const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
  const samples = noise.getChannelData(0)

  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1

  /** Loud at once, then gone. */
  const envelope = (at: number, volume: number, seconds: number, out: AudioNode, attack = 0.004) => {
    const gain = audio.createGain()

    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(volume, at + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
    gain.connect(out)

    return gain
  }

  const tone = (
    from: number,
    to: number,
    seconds: number,
    volume: number,
    { type = 'sine' as OscillatorType, delay = 0, out = master as AudioNode, at = audio.currentTime } = {}
  ) => {
    const start = at + delay
    const voice = audio.createOscillator()

    voice.type = type
    voice.frequency.setValueAtTime(from, start)
    voice.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + seconds)
    voice.connect(envelope(start, volume, seconds, out))
    voice.start(start)
    voice.stop(start + seconds + 0.02)
  }

  const hiss = (
    from: number,
    to: number,
    seconds: number,
    volume: number,
    { type = 'lowpass' as BiquadFilterType, delay = 0, out = master as AudioNode, at = audio.currentTime } = {}
  ) => {
    const start = at + delay
    const source = audio.createBufferSource()
    const filter = audio.createBiquadFilter()

    source.buffer = noise
    source.loop = true
    filter.type = type
    filter.frequency.setValueAtTime(from, start)
    filter.frequency.exponentialRampToValueAtTime(to, start + seconds)
    source.connect(filter).connect(envelope(start, volume, seconds, out))
    source.start(start, Math.random() * 0.8)
    source.stop(start + seconds + 0.02)
  }

  const melody = (steps: number[], every: number, volume: number, base = 440) =>
    steps.forEach((step, i) =>
      tone(noteOf(step, base), noteOf(step, base), every * 2.2, volume, { type: 'triangle', delay: i * every })
    )

  // Dozens of hits can land in one frame. Each kind has a shortest gap.
  const last = new Map<string, number>()

  const tooSoon = (kind: string, gap: number) => {
    const now = audio.currentTime

    if (now - (last.get(kind) ?? -1) < gap) return true
    last.set(kind, now)

    return false
  }

  const play = (event: GameEvent) => {
    if (audio.state !== 'running') {
      // The first chime comes before the browser has finished waking the sound.
      if (event.type === 'level') void audio.resume().then(() => audio.state === 'running' && play(event))

      return
    }

    switch (event.type) {
      case 'shot':
        tone(980 + Math.random() * 60, 240, 0.09, 0.05, { type: 'square' })
        break
      case 'struck':
        if (!tooSoon('struck', 0.05)) tone(520, 260, 0.05, 0.06, { type: 'triangle' })
        break
      case 'foeShot':
        if (!tooSoon('foeShot', 0.09)) tone(300, 520, 0.12, 0.06, { type: 'sawtooth' })
        break
      case 'destroyed':
        if (tooSoon('destroyed', 0.04)) break
        hiss(1800 / event.radius, 90, 0.28 + event.radius * 0.22, 0.32)
        tone(170 / event.radius, 38, 0.25 + event.radius * 0.15, 0.32)
        break
      case 'closeCall':
        if (!tooSoon('closeCall', 0.12)) tone(1250, 1900, 0.12, 0.09)
        break
      case 'charge':
        hiss(300, 2600, 0.5, 0.28, { type: 'bandpass' })
        tone(90, 320, 0.45, 0.2, { type: 'sawtooth' })
        break
      case 'shipHit':
        hiss(2600, 60, 0.9, 0.6)
        tone(240, 30, 0.8, 0.5, { type: 'sawtooth' })
        break
      case 'warning':
        ;[0, 0.5, 1].forEach(delay => {
          tone(466, 466, 0.22, 0.13, { type: 'square', delay })
          tone(349, 349, 0.22, 0.13, { type: 'square', delay: delay + 0.24 })
        })
        break
      case 'bossDown':
        for (let i = 0; i < 9; i++) hiss(900 + Math.random() * 1400, 70, 0.4, 0.3, { delay: i * 0.12 })
        hiss(2400, 30, 2.4, 0.8, { delay: 1.1 })
        tone(110, 22, 2, 0.7, { delay: 1.1 })
        break
      case 'firepower':
        melody([0, 4, 7, 12, 16], 0.08, 0.12)
        break
      case 'level':
        melody([0, 7, 12], 0.12, 0.12)
        break
      case 'over':
        melody([12, 8, 5, 0], 0.24, 0.16, 220)
        break
      case 'won':
        melody([0, 4, 7, 12, 7, 12, 16, 19, 24], 0.13, 0.16)
        break
    }
  }

  // ── Music ──────────────────────────────────────────────────────────────
  let mood: { level: number; boss: boolean } | null = null
  let step = 0
  let nextStep = 0

  const playStep = (at: number, { level, boss }: { level: number; boss: boolean }) => {
    const bar = Math.floor(step / 16) % 4
    const beat = step % 16
    const chord = (boss ? BOSS_CHORDS : CHORDS)[bar]
    const out = score

    // Each level adds a voice: bass, arpeggio, kick, hats, then a high line.
    if (beat % 4 === 0 || (boss && beat % 2 === 0) || beat === 14) {
      const root = noteOf(chord[0], 55)

      tone(root, root, 0.2, 0.42, { type: 'sawtooth', at, out: bassFilter })
    }

    if (beat % 2 === 0 || level > 2) {
      const pitch = noteOf(chord[ARPEGGIO[step % 8]] + (beat > 7 ? 12 : 0), 220)

      tone(pitch, pitch, 0.16, 0.13, { type: 'triangle', at, out })
    }

    if ((level > 1 || boss) && beat % 4 === 0) tone(130, 40, 0.16, 0.5, { at, out })
    if ((level > 2 || boss) && beat % 4 === 2) hiss(8000, 6000, 0.05, 0.12, { type: 'highpass', at, out })
    if ((level > 3 || boss) && beat % 8 === 4) hiss(2400, 900, 0.14, 0.22, { type: 'bandpass', at, out })

    if (level > 4 && beat % 8 === 0) {
      const high = noteOf(chord[2] + 12, 440)

      tone(high, high, 0.5, 0.06, { at, out })
    }
  }

  const bassFilter = audio.createBiquadFilter()

  bassFilter.type = 'lowpass'
  bassFilter.frequency.value = 420
  bassFilter.connect(score)

  const timer = setInterval(() => {
    if (!mood || audio.state !== 'running') return
    const beatsPerMinute = 104 + mood.level * 7 + (mood.boss ? 14 : 0)

    if (nextStep < audio.currentTime) nextStep = audio.currentTime + 0.03

    while (nextStep < audio.currentTime + LOOKAHEAD) {
      playStep(nextStep, mood)
      nextStep += 60 / beatsPerMinute / 4
      step++
    }
  }, 50)

  return {
    play,
    music(next) {
      if (next && !mood) step = 0
      mood = next
      score.gain.setTargetAtTime(next ? MUSIC_VOLUME : 0, audio.currentTime, 0.25)
    },
    mute(muted) {
      master.gain.setTargetAtTime(muted ? 0 : VOLUME, audio.currentTime, 0.02)
    },
    resume() {
      void audio.resume()
    },
    suspend() {
      void audio.suspend()
    },
    dispose() {
      clearInterval(timer)
      void audio.close()
    }
  }
}
