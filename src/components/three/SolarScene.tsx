'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import {
  CSS2DObject,
  CSS2DRenderer,
} from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import gsap from 'gsap'
import {
  CAMERA_FOV,
  PLANETS,
  SUN_SIZE,
  type SectionId,
} from '@/constants/solarSystem'

// Top-down orbit view — camera elevated on Y axis with slight forward tilt
const CAM_DEFAULT = { x: 0, y: 18, z: 6 }
const PARALLAX = [0.02, 0.06, 0.12] as const

interface Props {
  section: SectionId | null
  onOpen: (id: SectionId) => void
}

export default function SolarScene({ section, onOpen }: Props) {
  const mountRef = useRef<HTMLDivElement>(null)
  const onOpenRef = useRef(onOpen)
  const flyRef = useRef<((id: SectionId | null) => void) | null>(null)

  useEffect(() => {
    onOpenRef.current = onOpen
  }, [onOpen])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // ── Scene ────────────────────────────────────────────────────────────
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      CAMERA_FOV,
      mount.clientWidth / mount.clientHeight,
      0.1,
      1000,
    )
    camera.position.set(CAM_DEFAULT.x, CAM_DEFAULT.y, CAM_DEFAULT.z)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 1)
    mount.appendChild(renderer.domElement)

    const labelRenderer = new CSS2DRenderer()
    labelRenderer.setSize(mount.clientWidth, mount.clientHeight)
    labelRenderer.domElement.style.cssText =
      'position:absolute;top:0;left:0;pointer-events:none;'
    mount.appendChild(labelRenderer.domElement)

    // ── Lights ───────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.4))
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0)
    dirLight.position.set(5, 8, 5)
    scene.add(dirLight)

    // ── Stars — 3 depth layers, spherically distributed for top-down view ─
    const STAR_CFG = [
      { count: 500, spread: 80, size: 0.008 },
      { count: 500, spread: 60, size: 0.012 },
      { count: 400, spread: 40, size: 0.018 },
    ] as const

    const starMats: THREE.PointsMaterial[] = []
    const starGroups = STAR_CFG.map(({ count, spread, size }) => {
      const geo = new THREE.BufferGeometry()
      const pos = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * spread
        pos[i * 3 + 1] = (Math.random() - 0.5) * spread
        pos[i * 3 + 2] = (Math.random() - 0.5) * spread
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      const mat = new THREE.PointsMaterial({
        color: 0xffffff,
        size,
        sizeAttenuation: true,
      })
      starMats.push(mat)
      const pts = new THREE.Points(geo, mat)
      scene.add(pts)
      return pts
    })

    // ── Sun + halo ───────────────────────────────────────────────────────
    const sunMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 1,
    })
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(SUN_SIZE, 32, 32),
      sunMat,
    )
    scene.add(sun)
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.1,
      side: THREE.BackSide,
    })
    scene.add(
      new THREE.Mesh(new THREE.SphereGeometry(SUN_SIZE * 2.5, 48, 48), haloMat),
    )

    // ── Orbit rings ──────────────────────────────────────────────────────
    const ringMats: THREE.MeshBasicMaterial[] = []
    PLANETS.forEach((p) => {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.5,
      })
      ringMats.push(mat)
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(p.orbitRadius, 0.018, 8, 128),
        mat,
      )
      ring.rotation.x = Math.PI / 2
      scene.add(ring)
    })

    // ── Planets + CSS2D section name labels ───────────────────────────────
    type PE = {
      mesh: THREE.Mesh
      id: SectionId
      angle: number
      speed: number
      r: number
      size: number
    }
    const planets: PE[] = []
    const meshById = new Map<SectionId, THREE.Mesh>()

    PLANETS.forEach((p) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(p.size, 48, 32),
        new THREE.MeshStandardMaterial({
          color: p.color,
          metalness: 0.1,
          roughness: 0.8,
        }),
      )
      mesh.position.x = Math.cos(p.initialAngle) * p.orbitRadius
      mesh.position.z = Math.sin(p.initialAngle) * p.orbitRadius
      scene.add(mesh)
      meshById.set(p.id, mesh)

      // Earth — blue atmosphere halo
      if (p.id === 'what-i-do') {
        mesh.add(
          new THREE.Mesh(
            new THREE.SphereGeometry(p.size * 1.14, 24, 24),
            new THREE.MeshBasicMaterial({
              color: 0x4a90d9,
              transparent: true,
              opacity: 0.22,
              side: THREE.BackSide,
            }),
          ),
        )
      }

      // Jupiter — procedural horizontal band texture
      if (p.id === 'organisation') {
        const cvs = document.createElement('canvas')
        cvs.width = 512
        cvs.height = 256
        const ctx = cvs.getContext('2d')!
        const BANDS = [
          '#C47035',
          '#EAB870',
          '#C47035',
          '#D49060',
          '#B86030',
          '#EECC88',
          '#C47035',
          '#D49060',
          '#B86030',
          '#EAB870',
          '#C47035',
        ]
        const bh = cvs.height / BANDS.length
        BANDS.forEach((c, i) => {
          ctx.fillStyle = c
          ctx.fillRect(0, i * bh, cvs.width, bh)
        })
        const jupMat = mesh.material as THREE.MeshStandardMaterial
        jupMat.map = new THREE.CanvasTexture(cvs)
        jupMat.color.setHex(0xffffff)
        jupMat.needsUpdate = true
      }

      // Saturn — C / B / Cassini Division / A ring bands, flat in orbit plane
      if (p.id === 'education') {
        const RINGS = [
          { inner: 1.5, outer: 1.7, color: 0xc0a860, opacity: 0.32 }, // C ring — faint, inner
          { inner: 1.7, outer: 2.1, color: 0xf0e0a0, opacity: 0.88 }, // B ring — brightest, widest
          { inner: 2.1, outer: 2.15, color: 0x060404, opacity: 0.94 }, // Cassini Division — dark gap
          { inner: 2.15, outer: 2.52, color: 0xd8c080, opacity: 0.66 }, // A ring
        ]
        RINGS.forEach(({ inner, outer, color, opacity }) => {
          const band = new THREE.Mesh(
            new THREE.RingGeometry(p.size * inner, p.size * outer, 64),
            new THREE.MeshBasicMaterial({
              color,
              side: THREE.DoubleSide,
              transparent: true,
              opacity,
              depthWrite: false,
            }),
          )
          // Saturn's axial tilt (~27°) from orbit plane + diagonal orientation
          band.rotation.x = 1.1 // 63° from XY → 27° from orbit plane (XZ)
          band.rotation.z = 0.42 // diagonal lean so ring appears angled, not edge-on
          mesh.add(band)
        })
      }

      // Label uses CSS variables — inherits theme automatically from the document
      const el = document.createElement('div')
      el.textContent = p.section
      el.className = 'planet-label'
      const lbl = new CSS2DObject(el)
      // The camera looks down, so +z is down the screen.
      lbl.position.set(0, 0, p.size * (p.id === 'education' ? 1.7 : 1) + 0.5)
      mesh.add(lbl)

      planets.push({
        mesh,
        id: p.id,
        angle: p.initialAngle,
        speed: p.speed,
        r: p.orbitRadius,
        size: p.size,
      })
    })

    // ── Theme-aware material updates (called each frame, only acts on change) ─
    let lastTheme = ''
    const applyTheme = () => {
      const theme = document.documentElement.dataset.theme ?? 'dark'
      if (theme === lastTheme) return
      lastTheme = theme
      const dark = theme !== 'light'
      renderer.setClearColor(dark ? 0x000000 : 0xf5f5f0, 1)
      starMats.forEach((m, i) => {
        m.color.setHex(dark ? 0xffffff : 0x111111)
        m.size = dark ? STAR_CFG[i].size : STAR_CFG[i].size * 3
        m.needsUpdate = true
      })
      ringMats.forEach((m) => {
        m.color.setHex(dark ? 0xffffff : 0x000000)
        m.opacity = dark ? 0.2 : 0.1
        m.needsUpdate = true
      })
      sunMat.color.setHex(dark ? 0xffffff : 0xc8762c)
      sunMat.emissive.setHex(dark ? 0xffffff : 0xc8762c)
      sunMat.emissiveIntensity = dark ? 1.0 : 0.75
      sunMat.needsUpdate = true
      haloMat.color.setHex(dark ? 0xffffff : 0xd4813a)
      haloMat.opacity = dark ? 0.04 : 0.08
      haloMat.needsUpdate = true
    }

    // ── Flights ──────────────────────────────────────────────────────────
    let hoveredPlanetId: SectionId | null = null // paused while the mouse is over it
    let openPlanetId: SectionId | null = null // paused while the camera is at it
    const lookTarget = { x: 0, y: 0, z: 0 }
    const view = { x: 0 } // horizontal framing, in pixels

    // Home sits right of the name; an open planet sits left of the drawer.
    const framing = () =>
      openPlanetId
        ? Math.min(mount.clientWidth * 0.45, 520) / 2
        : -mount.clientWidth * 0.16
    const applyView = () => {
      const { clientWidth: w, clientHeight: h } = mount
      camera.setViewOffset(w, h, view.x, 0, w, h)
      camera.lookAt(lookTarget.x, lookTarget.y, lookTarget.z)
    }
    view.x = framing()
    applyView()

    flyRef.current = (id) => {
      if (id === openPlanetId) return
      openPlanetId = id
      const pDef = PLANETS.find((p) => p.id === id)
      const target = id ? meshById.get(id)?.position.clone() : undefined
      let dest = CAM_DEFAULT
      if (target && pDef) {
        const out = target.clone().normalize()
        const offset = pDef.size * 3 + 2.5
        dest = {
          x: target.x + out.x * offset,
          y: 4.5,
          z: target.z + out.z * offset,
        }
      }
      // A new flight replaces the one in progress, from wherever the camera is.
      const duration = id ? 1.5 : 1.2
      const flight = {
        duration: still ? 0 : duration,
        ease: 'power3.inOut',
        overwrite: true,
      }
      gsap.to(camera.position, { ...dest, ...flight })
      gsap.to(lookTarget, {
        x: target?.x ?? 0,
        y: 0,
        z: target?.z ?? 0,
        ...flight,
      })
      gsap.to(view, { x: framing(), ...flight, onUpdate: applyView })
    }

    // ── Raycasting ───────────────────────────────────────────────────────
    const raycaster = new THREE.Raycaster()
    const m2d = new THREE.Vector2()
    const meshList = planets.map((p) => p.mesh)

    const planetAt = (e: MouseEvent) => {
      const rect = mount.getBoundingClientRect()
      m2d.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      m2d.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(m2d, camera)
      const hit = raycaster.intersectObjects(meshList)[0]?.object
      // Saturn's rings and Earth's halo are children of their planet.
      return planets.find((p) => p.mesh === hit || p.mesh === hit?.parent)
    }

    const onClick = (e: MouseEvent) => {
      const planet = planetAt(e)
      if (planet) onOpenRef.current(planet.id)
    }

    let tx = 0,
      ty = 0
    const onMouseMove = (e: MouseEvent) => {
      tx = (e.clientX - window.innerWidth / 2) / window.innerWidth
      ty = (e.clientY - window.innerHeight / 2) / window.innerHeight
      const hit = planetAt(e)
      hoveredPlanetId = hit ? hit.id : null
      mount.style.cursor = hit ? 'pointer' : 'default'
    }
    const onMouseLeave = () => {
      hoveredPlanetId = null
    }

    mount.addEventListener('click', onClick)
    mount.addEventListener('mouseleave', onMouseLeave)
    mount.addEventListener('mousemove', onMouseMove)

    // ── Animation loop ───────────────────────────────────────────────────
    let mx = 0,
      my = 0
    let animId = 0,
      lastT = 0

    const animate = (t: number) => {
      const dt = Math.min((t - lastT) / 1000, 0.05)
      lastT = t

      mx += (tx - mx) * 0.08
      my += (ty - my) * 0.08

      // Orbit — frozen while hovered (for click accuracy) or while camera is zoomed in
      planets.forEach((p) => {
        if (!still && p.id !== hoveredPlanetId && p.id !== openPlanetId)
          p.angle += p.speed * dt
        p.mesh.position.x = Math.cos(p.angle) * p.r
        p.mesh.position.z = Math.sin(p.angle) * p.r
      })

      // Top-down parallax: mouse X → star X, mouse Y → star Z depth
      starGroups.forEach((g, i) => {
        g.position.x = mx * PARALLAX[i] * 8
        g.position.z = -my * PARALLAX[i] * 8
      })

      if (!still) sun.scale.setScalar(1 + Math.sin(t * 0.001) * 0.025)

      applyTheme()
      renderer.render(scene, camera)
      labelRenderer.render(scene, camera)
      animId = requestAnimationFrame(animate)
    }
    animId = requestAnimationFrame(animate)

    const onResize = () => {
      const w = mount.clientWidth,
        h = mount.clientHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
      labelRenderer.setSize(w, h)
      gsap.killTweensOf(view)
      view.x = framing()
      applyView()
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(animId)
      mount.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('resize', onResize)
      mount.removeEventListener('click', onClick)
      mount.removeEventListener('mouseleave', onMouseLeave)
      renderer.dispose()
      if (mount.contains(renderer.domElement))
        mount.removeChild(renderer.domElement)
      if (mount.contains(labelRenderer.domElement))
        mount.removeChild(labelRenderer.domElement)
      gsap.killTweensOf([camera.position, lookTarget, view])
      flyRef.current = null
    }
  }, [])

  // Declared after the scene effect, so a deep link flies on first mount.
  useEffect(() => {
    flyRef.current?.(section)
  }, [section])

  return <div ref={mountRef} className="scene" aria-hidden="true" />
}
