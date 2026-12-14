export type SectionId =
  | 'about'
  | 'work'
  | 'what-i-do'
  | 'skills'
  | 'organisation'
  | 'education'

export interface Planet {
  id: SectionId // also the deep-link hash: /home#work
  planet: string
  section: string
  teaser: string
  orbitRadius: number
  size: number
  speed: number // radians/second
  initialAngle: number // radians
  color: number // flat surface colour
  accent: string // the same planet as a CSS colour
}

// In order from the Sun. Apparent size beats scale accuracy.
export const PLANETS: Planet[] = [
  { id: 'about',        planet: 'Mercury', section: 'About',        teaser: 'Profile, almost 3 years',                orbitRadius: 2.2,  size: 0.36, speed: 0.2,   initialAngle: 1,   color: 0x9a9590, accent: '#a8a29a' },
  { id: 'work',         planet: 'Venus',   section: 'Work',         teaser: 'ClaimMind, Gaussian, Kalbe Farma',       orbitRadius: 3.2,  size: 0.5,  speed: 0.15,  initialAngle: 4.2, color: 0xe3c08a, accent: '#e8c98f' },
  { id: 'what-i-do',    planet: 'Earth',   section: 'What I do',    teaser: 'System architecture, security, backend', orbitRadius: 4.25, size: 0.52, speed: 0.12,  initialAngle: 0.3, color: 0x2f7fd6, accent: '#5b9be0' },
  { id: 'skills',       planet: 'Mars',    section: 'Skills',       teaser: '6 groups, and where each was used',      orbitRadius: 5.25, size: 0.42, speed: 0.095, initialAngle: 2.3, color: 0xc2502a, accent: '#e2673a' },
  { id: 'organisation', planet: 'Jupiter', section: 'Organisation', teaser: 'GDSC BINUS Malang, Chapter Lead',        orbitRadius: 6.9,  size: 1,    speed: 0.06,  initialAngle: 3.6, color: 0xd9a577, accent: '#d9a577' },
  { id: 'education',    planet: 'Saturn',  section: 'Education',    teaser: 'BINUS University, summa cum laude',      orbitRadius: 8.8,  size: 0.8,  speed: 0.045, initialAngle: 5.4, color: 0xe8d09a, accent: '#e8d09a' },
]

export const SUN_SIZE = 0.75
export const CAMERA_FOV = 58
