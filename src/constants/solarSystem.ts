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
  color: number // shown until the surface map arrives
  accent: string // the same planet as a CSS colour
  tilt: number // real axial tilt, degrees
  spin: number // radians/second
  texture: string
  ring?: { inner: number; outer: number; texture: string } // × size
  gradient: string // the same planet without WebGL
}

// In order from the Sun. Apparent size beats scale accuracy.
export const PLANETS: Planet[] = [
  {
    id: 'about',
    planet: 'Mercury',
    section: 'About',
    teaser: 'Profile, almost 3 years',
    orbitRadius: 2.2,
    size: 0.36,
    speed: 0.2,
    initialAngle: 1,
    color: 0x9a9590,
    accent: '#a8a29a',
    tilt: 0.03,
    spin: 0.02,
    texture: '/textures/2k_mercury.jpg',
    gradient:
      'radial-gradient(circle at 36% 32%, #d6d2cc, #8f8a84 50%, #4a4642)',
  },
  {
    id: 'work',
    planet: 'Venus',
    section: 'Work',
    teaser: 'ClaimMind, Gaussian, Kalbe Farma',
    orbitRadius: 3.2,
    size: 0.5,
    speed: 0.15,
    initialAngle: 4.2,
    color: 0xe3c08a,
    accent: '#e8c98f',
    tilt: 177.4,
    spin: 0.01,
    texture: '/textures/2k_venus_atmosphere.jpg',
    gradient:
      'radial-gradient(circle at 36% 32%, #f7e6c0, #d9b274 50%, #8a6a36)',
  },
  {
    id: 'what-i-do',
    planet: 'Earth',
    section: 'What I do',
    teaser: 'System architecture, security, backend',
    orbitRadius: 4.25,
    size: 0.52,
    speed: 0.12,
    initialAngle: 0.3,
    color: 0x2f7fd6,
    accent: '#5b9be0',
    tilt: 23.4,
    spin: 0.12,
    texture: '/textures/2k_earth_daymap.jpg',
    gradient:
      'radial-gradient(circle at 36% 32%, #9fd0f5, #2e6cb5 45%, #16386e)',
  },
  {
    id: 'skills',
    planet: 'Mars',
    section: 'Skills',
    teaser: '6 groups, and where each was used',
    orbitRadius: 5.25,
    size: 0.42,
    speed: 0.095,
    initialAngle: 2.3,
    color: 0xc2502a,
    accent: '#e2673a',
    tilt: 25.2,
    spin: 0.12,
    texture: '/textures/2k_mars.jpg',
    gradient:
      'radial-gradient(circle at 36% 30%, #f08a5d, #b5411a 52%, #5e1f07)',
  },
  {
    id: 'organisation',
    planet: 'Jupiter',
    section: 'Organisation',
    teaser: 'GDSC BINUS Malang, Chapter Lead',
    orbitRadius: 6.9,
    size: 1,
    speed: 0.06,
    initialAngle: 3.6,
    color: 0xd9a577,
    accent: '#d9a577',
    tilt: 3.1,
    spin: 0.29,
    texture: '/textures/2k_jupiter.jpg',
    gradient:
      'repeating-linear-gradient(180deg, #c47035 0 9%, #eab870 9% 16%, #d49060 16% 27%, #b86030 27% 34%)',
  },
  {
    id: 'education',
    planet: 'Saturn',
    section: 'Education',
    teaser: 'BINUS University, summa cum laude',
    orbitRadius: 8.8,
    size: 0.8,
    speed: 0.045,
    initialAngle: 5.4,
    color: 0xe8d09a,
    accent: '#e8d09a',
    tilt: 26.7,
    spin: 0.27,
    texture: '/textures/2k_saturn.jpg',
    ring: {
      inner: 1.24,
      outer: 2.27,
      texture: '/textures/2k_saturn_ring_alpha.png',
    },
    gradient:
      'radial-gradient(circle at 36% 30%, #f5eac8, #e8d09a 45%, #a8803f)',
  },
]
