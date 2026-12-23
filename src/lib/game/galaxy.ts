import * as THREE from 'three'

const RADIUS = 34
const ARMS = 4
const WINDING = 3.1 // how tightly the arms wind
const FLEET = 46

/**
 * The Milky Way, from its first stars to its last stand. `age` runs from 0 to 5
 * with the levels:
 *
 * 0 to 1  a dark cloud in which the first stars light up
 * 1 to 2  the cloud collapses into a spinning disc
 * 2 to 3  a smaller galaxy falls in and is torn apart
 * 3 to 4  the bar and the spiral arms take shape
 * 4 to 5  the invasion turns it red, from the rim inwards
 *
 * It is all one cloud of points, and the shader works out where each one is at
 * any age. So time can run fast, slowly or backwards.
 */
const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  uniform float uLight;
  uniform float uCollapse;
  uniform float uMerge;
  uniform float uArms;
  uniform float uBar;
  uniform float uInvade;
  attribute vec4 aOrbit; // radius, arm angle, scatter around the arm, height
  attribute vec4 aLook; // size, brightness, warmth, moment it lights up
  attribute float aGuest; // 1 for stars of the smaller galaxy
  varying vec4 vColor;

  void main() {
    float r = aOrbit.x;
    float away = r / ${RADIUS.toFixed(1)};

    // In the young cloud, every star is anywhere in a rough ball.
    vec3 cloud = position * mix(1.0, 0.92, uCollapse);

    // In the disc, scatter spreads them all round until the arms gather them.
    float gather = mix(1.0, 0.17 + 0.16 * (1.0 - away), uArms);
    float angle = aOrbit.y + aOrbit.z * gather + uTime * 0.035;
    angle += (1.0 - uArms) * uCollapse * uTime * 0.03 / (away + 0.25);
    vec3 disc = vec3(cos(angle) * r, aOrbit.w * mix(3.0, 1.0, uArms), sin(angle) * r);

    // The middle stretches into a bar.
    float core = smoothstep(0.3, 0.0, away) * uBar;
    float turn = uTime * 0.035;
    vec2 along = vec2(cos(turn), sin(turn));
    float onBar = dot(disc.xz, along);
    vec2 across = disc.xz - along * onBar;
    disc.xz = mix(disc.xz, along * onBar * 1.7 + across * 0.45, core);

    vec3 at = mix(cloud, disc, uCollapse);

    // The guest swings in from afar, passes the centre and is pulled apart.
    float fall = uMerge;
    vec3 centre = mix(vec3(46.0, 26.0, -8.0), vec3(-9.0, -5.0, 6.0), smoothstep(0.0, 0.55, fall));
    centre = mix(centre, vec3(0.0), smoothstep(0.5, 1.0, fall));
    vec3 swirl = position * 0.17;
    float torn = smoothstep(0.35, 1.0, fall);
    vec3 guest = centre + mix(swirl, swirl * 2.2 + normalize(position) * 3.0, torn);
    guest = mix(guest, at, smoothstep(0.7, 1.0, fall));
    at = mix(at, guest, aGuest);

    vec4 mv = modelViewMatrix * vec4(at, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aLook.x * uScale / -mv.z;

    float born = smoothstep(aLook.w - 0.12, aLook.w + 0.05, uLight);
    vec3 young = vec3(0.55, 0.72, 1.0);
    vec3 old = vec3(1.0, 0.78, 0.5);
    vec3 first = vec3(0.72, 0.62, 1.0);
    vec3 color = mix(first, mix(young, old, aLook.z), uCollapse);
    color = mix(color, vec3(0.5, 1.0, 0.86), aGuest * (1.0 - smoothstep(0.8, 1.0, fall)));

    // Occupied space: red at the front line, dying embers behind it.
    float line = 1.12 - uInvade * 0.98;
    float taken = smoothstep(line - 0.05, line + 0.05, away + sin(angle * 5.0) * 0.05) * step(0.001, uInvade);
    float front = 1.0 - smoothstep(0.0, 0.14, abs(away - line));
    color = mix(color, vec3(0.72, 0.09, 0.05), taken);
    float power = mix(1.0, 0.42 + front * 1.6, taken);

    float twinkle = 0.85 + 0.15 * sin(uTime * 2.0 + aLook.w * 90.0);
    vColor = vec4(color, aLook.y * born * power * twinkle);
  }`

const fragment = /* glsl */ `
  varying vec4 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float light = 1.0 - d;
    gl_FragColor = vec4(vColor.rgb, light * light * vColor.a);
  }`

const lampVertex = /* glsl */ `
  uniform float uScale;
  varying vec4 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = 1.5 * uScale / -mv.z;
    vColor = vec4(1.0, 0.2, 0.1, 1.0);
  }`

const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2

function createStars(stars: number, puffs: number) {
  const guests = Math.round(stars * 0.13)
  const total = stars + puffs + guests
  const position = new Float32Array(total * 3)
  const orbit = new Float32Array(total * 4)
  const look = new Float32Array(total * 4)
  const guest = new Float32Array(total)
  const at = new THREE.Vector3()

  for (let i = 0; i < total; i++) {
    const puff = i >= stars && i < stars + puffs // soft gas between the stars
    const bulge = !puff && Math.random() < 0.26
    const between = Math.random() < 0.34 // some never join an arm
    const r = bulge ? Math.abs(gauss()) * RADIUS * 0.26 : (0.1 + Math.random() ** 0.8 * 0.9) * RADIUS
    const away = r / RADIUS
    const arm = Math.floor(Math.random() * ARMS)

    at.randomDirection().multiplyScalar(RADIUS * (0.15 + Math.random() * 0.8))
    at.toArray(position, i * 3)
    orbit.set(
      [
        r,
        (arm / ARMS) * Math.PI * 2 - Math.log(away + 0.12) * WINDING,
        bulge || between
          ? (Math.random() - 0.5) * Math.PI * 9
          : (gauss() * 0.8 + (Math.random() - 0.5) * 0.3) * Math.PI,
        gauss() * (bulge ? 3.2 * (1 - away) : 0.7)
      ],
      i * 4
    )
    look.set(
      puff
        ? [6 + Math.random() * 8, 0.022 + Math.random() * 0.03, Math.max(0, 0.8 - away * 1.3), Math.random() * 0.5]
        : [
            0.26 + Math.random() ** 6 * 1.1,
            (0.22 + Math.random() * 0.5) * (1 - away * 0.35),
            Math.min(1, Math.max(0, 1.05 - away * 1.7 + gauss() * 0.5)),
            Math.random()
          ],
      i * 4
    )
    guest[i] = i >= stars + puffs ? 1 : 0
  }

  const geometry = new THREE.BufferGeometry()

  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('aOrbit', new THREE.BufferAttribute(orbit, 4))
  geometry.setAttribute('aLook', new THREE.BufferAttribute(look, 4))
  geometry.setAttribute('aGuest', new THREE.BufferAttribute(guest, 1))

  return geometry
}

/** Distant invaders, seen as dark hulls with a red light each. */
function createFleet(scene: THREE.Scene, uScale: THREE.IUniform<number>) {
  const profile = [
    [0, -0.18],
    [0.9, -0.03],
    [1, 0.03],
    [0.5, 0.16],
    [0, 0.3]
  ].map(([x, y]) => new THREE.Vector2(x, y))

  const hulls = new THREE.InstancedMesh(
    new THREE.LatheGeometry(profile, 18),

    // Transparent only to be drawn after the stars, which it then blots out.
    new THREE.MeshStandardMaterial({ color: 0x6b3a3c, roughness: 0.75, transparent: true }),
    FLEET
  )

  const ships = Array.from({ length: FLEET }, (_, i) => ({
    x: (Math.random() - 0.5) * 84,
    y: Math.random() * 60 - 30,
    z: -34 - Math.random() * 20,
    size: i < 3 ? 4 : 0.35 + Math.random() * 0.6,
    speed: 0.6 + Math.random() * 1.3
  }))

  const lamps = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(FLEET * 3), 3)),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uScale },
      vertexShader: lampVertex,
      fragmentShader: fragment
    })
  )

  hulls.frustumCulled = lamps.frustumCulled = false
  hulls.renderOrder = 1
  lamps.renderOrder = 2
  scene.add(hulls, lamps)

  return { hulls, ships, lamps }
}

export function createGalaxy(scene: THREE.Scene, light: boolean) {
  const uniforms = {
    uTime: { value: 0 },
    uScale: { value: 1 },
    uLight: { value: 0 },
    uCollapse: { value: 0 },
    uMerge: { value: 0 },
    uArms: { value: 0 },
    uBar: { value: 0 },
    uInvade: { value: 0 }
  }

  const stars = new THREE.Points(
    light ? createStars(7000, 420) : createStars(15000, 700),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment
    })
  )

  stars.frustumCulled = false // the shader moves the stars
  stars.renderOrder = -5
  stars.position.set(0, 5, -62)
  scene.add(stars)

  const { hulls, ships, lamps } = createFleet(scene, uniforms.uScale)
  const matrix = new THREE.Matrix4()
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.05, 0, 0))
  const place = new THREE.Vector3()
  const scale = new THREE.Vector3()

  return {
    setScale(pixels: number) {
      uniforms.uScale.value = pixels
    },
    update(age: number, dt: number) {
      const { smoothstep } = THREE.MathUtils
      const invade = smoothstep(age, 4, 4.9)

      uniforms.uTime.value += dt
      uniforms.uLight.value = 0.12 + smoothstep(age, 0, 1.1)
      uniforms.uCollapse.value = smoothstep(age, 0.75, 1.9)
      uniforms.uMerge.value = THREE.MathUtils.clamp((age - 1.7) / 1.4, 0, 1)
      uniforms.uArms.value = smoothstep(age, 2.7, 3.7)
      uniforms.uBar.value = smoothstep(age, 2.9, 3.8)
      uniforms.uInvade.value = invade

      // It tips towards us as it flattens, so that the arms can be seen.
      stars.rotation.set(0.45 + smoothstep(age, 2, 3.6) * 0.5, 0, 0.32)

      hulls.visible = lamps.visible = invade > 0.01
      if (!hulls.visible) return
      ships.forEach((ship, i) => {
        ship.y -= ship.speed * dt
        if (ship.y < -34) ship.y = 34

        // They arrive from above, one after another.
        const arrived = smoothstep(invade, (i / FLEET) * 0.7, (i / FLEET) * 0.7 + 0.3)

        place.set(ship.x, ship.y + (1 - arrived) * 60, ship.z)
        scale.setScalar(ship.size)
        hulls.setMatrixAt(i, matrix.compose(place, tilt, scale))
        lamps.geometry.attributes.position.setXYZ(i, place.x, place.y - ship.size * 0.2, place.z + ship.size)
      })
      hulls.instanceMatrix.needsUpdate = true
      lamps.geometry.attributes.position.needsUpdate = true
    }
  }
}
