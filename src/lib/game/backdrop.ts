import * as THREE from 'three'

import { createGalaxy } from './galaxy'

const STREAKS = 200
const SHARPNESS = 0.5 // of the screen's pixels: far things are a little out of focus

const pictureVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }`

const pictureFragment = /* glsl */ `
  uniform sampler2D uPicture;
  uniform float uLane; // half the field's width, as a share of half the window's
  varying vec2 vUv;
  void main() {
    vec3 color = texture2D(uPicture, vUv).rgb;

    // Bright cores are held down, so that only what can hurt you is white.
    color = color / (1.0 + color * 0.5) * 0.92;

    // Dimmer outside the field, and towards the edges of the window.
    float side = abs(vUv.x - 0.5) * 2.0;
    color *= mix(1.0, 0.5, smoothstep(uLane - 0.02, uLane + 0.1, side) * step(uLane, 0.99));
    color *= 1.0 - 0.35 * dot(vUv - 0.5, vUv - 0.5) * 2.0;

    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    gl_FragColor = vec4(color + (grain - 0.5) / 255.0, 1.0);
  }`

/**
 * Everything behind the fight. It is drawn into a picture of its own, and that
 * picture is laid down before the game. So nothing here can ever cover, or be
 * mistaken for, something that flies in the field.
 */
export function createBackdrop({ light }: { light: boolean }) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400)
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
  const galaxy = createGalaxy(scene, light)
  const lamp = new THREE.DirectionalLight(0xffd8c8, 1.2)

  lamp.position.set(-6, 9, 4)
  scene.add(lamp, new THREE.AmbientLight(0xff9a80, 0.6)) // for the hulls of the fleet

  const streaks = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }),
    STREAKS
  )

  const stars = Array.from({ length: STREAKS }, () => ({
    x: (Math.random() - 0.5) * 130,
    y: (Math.random() - 0.5) * 80,
    z: -8 - Math.random() * 60,
    size: 0.06 + Math.random() * 0.1
  }))

  streaks.frustumCulled = false
  scene.add(streaks)

  const picture = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { uPicture: { value: target.texture }, uLane: { value: 1 } },
      vertexShader: pictureVertex,
      fragmentShader: pictureFragment
    })
  )

  const wall = new THREE.Scene()

  picture.frustumCulled = false
  wall.add(picture)

  const matrix = new THREE.Matrix4()

  return {
    setSize(width: number, height: number, pixelRatio: number, halfFov: number, lane: number) {
      const tall = Math.max(1, Math.round(height * pixelRatio * SHARPNESS))

      target.setSize(Math.max(1, Math.round(width * pixelRatio * SHARPNESS)), tall)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      galaxy.setScale(tall / 2 / halfFov)
      picture.material.uniforms.uLane.value = lane
    },

    /** `age` is the galaxy's, see galaxy.ts; `rush` is how fast space goes by. */
    update(age: number, rush: number, dt: number) {
      stars.forEach((star, i) => {
        star.y -= (3 + (star.z + 68) * 0.06) * rush * dt
        if (star.y < -42) star.y += 84
        matrix.makeScale(star.size, star.size * (1 + rush * 1.4), 1)
        matrix.setPosition(star.x, star.y, star.z)
        streaks.setMatrixAt(i, matrix)
      })
      streaks.instanceMatrix.needsUpdate = true
      galaxy.update(age, dt)
    },

    /** Leaves the canvas ready for the game to be drawn on top. */
    render(renderer: THREE.WebGLRenderer, from: THREE.Vector3) {
      camera.position.copy(from)
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.clear()
      renderer.render(wall, camera)
      renderer.clearDepth()
    },
    dispose() {
      ;[scene, wall].forEach(each =>
        each.traverse(object => {
          if (!('geometry' in object)) return
          const { geometry, material } = object as THREE.Mesh

          geometry.dispose()
          ;[material].flat().forEach(one => one.dispose())
        })
      )
      target.dispose()
    }
  }
}
