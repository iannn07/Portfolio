import gsap from 'gsap'
import * as THREE from 'three'
import { PLANETS } from '@/constants/solarSystem'
import { setIntroStage } from '@/lib/intro'

const GRAINS = 1800
const GAS = [0x8a6f5a, 0xb08968, 0x6f86b8, 0xd9b38c, 0x9aa6c8]

const nebulaVertex = /* glsl */ `
  uniform float uShow;
  uniform float uCollapse;
  uniform float uSpin;
  uniform float uClump;
  uniform float uClear;
  uniform float uPixelRatio;
  attribute vec4 aPath; // cloud radius, disk radius, orbit radius, angle
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float collapse = smoothstep(0.0, 1.0, uCollapse);
    float r = mix(aPath.y, aPath.z, smoothstep(0.0, 1.0, uClump));
    // Inner grains orbit faster, as Kepler's third law says.
    float angle = aPath.w + uSpin * 2.2 / pow(max(r, 0.8), 1.5);
    vec3 disk = vec3(
      cos(angle) * r,
      position.y * 0.35 * (1.0 - uClump),
      sin(angle) * r
    );
    vec4 mv = modelViewMatrix * vec4(mix(position * aPath.x, disk, collapse), 1.0);
    gl_Position = projectionMatrix * mv;
    float size = mix(3.2, 1.8, collapse);
    gl_PointSize = min(size * uPixelRatio * 140.0 / max(-mv.z, 0.5), 24.0);
    vColor = aColor;
    vAlpha = uShow * (1.0 - uClear) * 0.55;
  }`
const nebulaFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vColor, smoothstep(0.5, 0.0, d) * vAlpha);
  }`

/** Each grain knows its place in the cloud, in the disk and on an orbit. */
function createNebula(pixelRatio: number) {
  const direction = new Float32Array(GRAINS * 3)
  const path = new Float32Array(GRAINS * 4)
  const color = new Float32Array(GRAINS * 3)
  const at = new THREE.Vector3()
  const gas = GAS.map((hex) => new THREE.Color(hex))
  const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]

  for (let i = 0; i < GRAINS; i++) {
    at.randomDirection().toArray(direction, i * 3)
    const cloud = 10 + Math.random() * 12
    const disk = 1.2 + Math.random() ** 0.8 * 9
    const onOrbit = pick(PLANETS).orbitRadius + (Math.random() - 0.5) * 0.35
    const settled = Math.random() < 0.75 ? onOrbit : disk
    path.set([cloud, disk, settled, Math.atan2(at.z, at.x)], i * 4)
    pick(gas).toArray(color, i * 3)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(direction, 3))
  geometry.setAttribute('aPath', new THREE.BufferAttribute(path, 4))
  geometry.setAttribute('aColor', new THREE.BufferAttribute(color, 3))
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uShow: { value: 0 },
      uCollapse: { value: 0 },
      uSpin: { value: 0 },
      uClump: { value: 0 },
      uClear: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: nebulaVertex,
    fragmentShader: nebulaFragment,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false // the shader moves the grains
  return points
}

export interface IntroStageSet {
  scene: THREE.Scene
  camera: THREE.Camera
  view: { x: number; y: number }
  home: { position: THREE.Vector3; view: { x: number; y: number } }
  starUniforms: { uExpand: { value: number }; uFade: { value: number } }
  sun: THREE.Object3D
  glow: THREE.Sprite
  orbits: THREE.BufferGeometry
  bodies: { birth: number }[]
  caption: HTMLElement
  pixelRatio: number
}

/** The press that skips the intro must not also open the planet beneath it. */
function swallowClick() {
  const swallow = (e: MouseEvent) => e.stopPropagation()
  const release = () => {
    // The click follows its pointerup at once; a cancelled press has none.
    setTimeout(() => window.removeEventListener('click', swallow, true))
    window.removeEventListener('pointerup', release, true)
    window.removeEventListener('pointercancel', release, true)
  }
  window.addEventListener('click', swallow, true)
  window.addEventListener('pointerup', release, true)
  window.addEventListener('pointercancel', release, true)
}

/**
 * 13.8 billion years in about 5.5 seconds, in the accepted order: the planets
 * grow out of the disk around the Sun, not out of the Sun. One flash only.
 * Any key or press jumps to the end. Returns a function that does the same.
 */
export function playIntro(set: IntroStageSet, onEnd: () => void) {
  const { scene, camera, view, home, starUniforms, sun, glow, caption } = set
  const nebula = createNebula(set.pixelRatio)
  const cloud = nebula.material.uniforms
  const points = set.orbits.attributes.position.count
  const drawn = { points: 0 }
  const drawOrbits = () => set.orbits.setDrawRange(0, Math.round(drawn.points))
  const sunSize = sun.scale.x
  const glowSize = glow.scale.x
  const far = home.position.clone().multiplyScalar(1.45)
  const size = (s: number) => ({ x: s, y: s, z: s })
  const say = (text: string) => () => {
    caption.textContent = text
  }

  scene.add(nebula)
  starUniforms.uExpand.value = 0
  starUniforms.uFade.value = 0.12
  set.bodies.forEach((body) => {
    body.birth = 0
  })
  drawOrbits()
  sun.scale.setScalar(0.001)
  glow.scale.setScalar(0.6)
  glow.material.opacity = 0
  camera.position.set(0, 1.4, 3.4)
  view.x = view.y = 0
  setIntroStage('playing')

  const end = () => {
    window.removeEventListener('keydown', skip, true)
    window.removeEventListener('pointerdown', press, true)
    scene.remove(nebula)
    nebula.geometry.dispose()
    nebula.material.dispose()
    setIntroStage(null)
    onEnd()
  }
  const timeline = gsap.timeline({ delay: 0.2, onComplete: end })
  const finish = () => {
    timeline.progress(1)
  }
  const skip = (e: KeyboardEvent) => {
    e.stopImmediatePropagation() // this key skips; it does not also navigate
    finish()
  }
  const press = (e: PointerEvent) => {
    if ((e.target as Element).closest('.system')) swallowClick()
    finish()
  }
  window.addEventListener('keydown', skip, true)
  window.addEventListener('pointerdown', press, true)

  timeline
    // Everything in one hot, dense point.
    .call(say('13.8 billion years ago'), undefined, 0)
    .to(caption, { autoAlpha: 1, duration: 0.4 }, 0.05)
    .to(glow.material, { opacity: 1, duration: 0.5, ease: 'power2.in' }, 0)
    .to(glow.scale, { ...size(1.6), duration: 0.6, ease: 'power2.in' }, 0)
    .to(glow.scale, { ...size(0.35), duration: 0.15, ease: 'power3.in' }, 0.6)
    // Space expands and cools: white, orange, red, dark.
    .to(glow.scale, { ...size(50), duration: 0.25, ease: 'expo.out' }, 0.75)
    .to(
      glow.material.color,
      { r: 1, g: 0.55, b: 0.25, duration: 0.55, ease: 'none' },
      0.8,
    )
    .to(
      glow.material.color,
      { r: 0.6, g: 0.12, b: 0.05, duration: 0.5, ease: 'none' },
      1.35,
    )
    .to(glow.material, { opacity: 0, duration: 0.8, ease: 'power2.in' }, 1.2)
    .to(
      starUniforms.uExpand,
      { value: 1, duration: 2, ease: 'power2.out' },
      0.75,
    )
    .to(
      camera.position,
      { x: far.x, y: far.y, z: far.z, duration: 2, ease: 'power3.inOut' },
      0.8,
    )
    // The first stars switch on.
    .to(caption, { autoAlpha: 0, duration: 0.3 }, 1.5)
    .to(
      starUniforms.uFade,
      { value: 1, duration: 0.8, ease: 'power1.inOut' },
      1.4,
    )
    // A cloud of gas and dust collapses and spins into a disk.
    .call(say('4.6 billion years ago'), undefined, 1.85)
    .to(caption, { autoAlpha: 1, duration: 0.4 }, 1.9)
    .to(cloud.uShow, { value: 1, duration: 0.7, ease: 'power1.out' }, 1.8)
    .to(cloud.uCollapse, { value: 1, duration: 1.5, ease: 'power2.inOut' }, 2.2)
    .to(cloud.uSpin, { value: 7, duration: 3, ease: 'none' }, 2.2)
    // The Sun ignites at its centre.
    .to(sun.scale, { ...size(sunSize), duration: 0.8, ease: 'expo.out' }, 3)
    .set(glow.material.color, { r: 1, g: 0.95, b: 0.85 }, 3)
    .set(glow.scale, size(0.6), 3)
    .to(glow.material, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 3)
    .to(glow.scale, { ...size(glowSize), duration: 0.8, ease: 'power2.out' }, 3)
    .to(glow.material.color, { r: 1, g: 1, b: 1, duration: 0.6 }, 3.4)
    // Dust gathers into rings, and the planets grow out of them.
    .to(cloud.uClump, { value: 1, duration: 1, ease: 'power2.inOut' }, 3.3)
    .to(
      set.bodies,
      { birth: 1, duration: 0.8, ease: 'back.out(1.2)', stagger: 0.1 },
      3.8,
    )
    .to(
      camera.position,
      {
        x: home.position.x,
        y: home.position.y,
        z: home.position.z,
        duration: 1.4,
        ease: 'power2.inOut',
      },
      3.7,
    )
    .to(view, { ...home.view, duration: 1.2, ease: 'power2.inOut' }, 3.8)
    // The young Sun clears the leftover gas; the orbits remain.
    .to(caption, { autoAlpha: 0, duration: 0.3 }, 3.9)
    .to(cloud.uClear, { value: 1, duration: 0.8, ease: 'power1.in' }, 4.2)
    .to(
      drawn,
      { points, duration: 0.9, ease: 'power2.inOut', onUpdate: drawOrbits },
      4.2,
    )
    // The name arrives last.
    .call(() => setIntroStage('name'), undefined, 4.5)
    .to({}, { duration: 0.4 }, 5.2)

  return finish
}
