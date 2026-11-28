import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  RingGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type InterleavedBuffer,
  type Group,
} from 'three'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { seededRandom } from '../../lib/math'

interface AIDataNetworkProps {
  readonly radius: number
  readonly center: number
  readonly amplitude: number
  readonly threadTop: number
  readonly density: number
  readonly pulses: number
  readonly reducedMotion: boolean
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const CORE_RADIUS = 1.05
const ARC_SEGMENTS = 18
const PLINTH_TOP = 0.42

const CYAN = new Color('#22c7f0')
const ELECTRIC = new Color('#2f6bff')
const HEART = new Color('#7fe9ff')
const WHITE = new Color('#ffffff')

interface Layout {
  readonly count: number
  readonly core: number
  readonly r: Float32Array
  readonly theta: Float32Array
  readonly phase: Float32Array
  readonly accent: Uint8Array
  readonly links: Uint16Array
  readonly threads: Uint16Array
}

function buildLayout(radius: number, density: number): Layout {
  const core = Math.max(28, Math.round(56 * density))
  const outer = Math.max(150, Math.round(420 * density))
  const count = core + outer
  const random = seededRandom(9)
  const r = new Float32Array(count)
  const theta = new Float32Array(count)
  const phase = new Float32Array(count)
  const accent = new Uint8Array(count)
  for (let index = 0; index < core; index += 1) {
    r[index] = CORE_RADIUS * Math.sqrt((index + 0.5) / core)
    theta[index] = index * GOLDEN
    phase[index] = random()
    accent[index] = 2
  }
  const inner = CORE_RADIUS + 0.25
  for (let index = 0; index < outer; index += 1) {
    const node = core + index
    const t = (index + 0.5) / outer
    r[node] = Math.sqrt(inner * inner + t * (radius * radius - inner * inner))
    theta[node] = index * GOLDEN + 0.6
    phase[node] = random()
    accent[node] = index % 13 === 0 || index % 13 === 5 ? 1 : 0
  }
  const pairs = new Set<string>()
  const links: number[] = []
  const xs = Array.from(r, (value, index) => Math.sin(theta[index]) * value)
  const zs = Array.from(r, (value, index) => -Math.cos(theta[index]) * value)
  for (let a = 0; a < count; a += 1) {
    const nearest: { index: number; distance: number }[] = []
    for (let b = 0; b < count; b += 1) {
      if (a === b) continue
      const distance = Math.hypot(xs[a] - xs[b], zs[a] - zs[b])
      if (nearest.length < 3 || distance < nearest[nearest.length - 1].distance) {
        nearest.push({ index: b, distance })
        nearest.sort((left, right) => left.distance - right.distance)
        if (nearest.length > 3) nearest.pop()
      }
    }
    for (const { index } of nearest) {
      const key = a < index ? `${a}:${index}` : `${index}:${a}`
      if (pairs.has(key)) continue
      pairs.add(key)
      links.push(a, index)
    }
  }
  const threads: number[] = []
  for (let index = 0; index < outer; index += 3) threads.push(core + index)
  return {
    count,
    core,
    r,
    theta,
    phase,
    accent,
    links: Uint16Array.from(links),
    threads: Uint16Array.from(threads),
  }
}

function gradientTexture(stops: readonly [number, string][], horizontal = false): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = horizontal ? 64 : 4
  canvas.height = horizontal ? 64 : 128
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = horizontal
      ? context.createRadialGradient(32, 32, 0, 32, 32, 32)
      : context.createLinearGradient(0, canvas.height, 0, 0)
    for (const [offset, color] of stops) gradient.addColorStop(offset, color)
    context.fillStyle = gradient
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

interface Arc {
  a: number
  b: number
  life: number
  duration: number
  lift: number
  readonly line: LineSegments2
  readonly material: LineMaterial
  readonly buffer: InterleavedBuffer
}

export function AIDataNetwork({ radius, center, amplitude, threadTop, density, pulses, reducedMotion }: AIDataNetworkProps) {
  const size = useThree((state) => state.size)
  const layout = useMemo(() => buildLayout(radius, density), [density, radius])
  const time = useRef(14)
  const orbit = useRef<Group>(null)

  const parts = useMemo(() => {
    const random = seededRandom(21)
    const nodes = new InstancedMesh(new IcosahedronGeometry(0.05, 1), new MeshBasicMaterial({ color: '#ffffff' }), layout.count)
    nodes.instanceMatrix.setUsage(DynamicDrawUsage)
    nodes.frustumCulled = false
    const tint = new Color()
    for (let index = 0; index < layout.count; index += 1) nodes.setColorAt(index, tint.set('#ffffff'))

    const threadGeometry = new BufferGeometry()
    const threadPositions = new Float32BufferAttribute(new Float32Array(layout.threads.length * 6), 3)
    threadPositions.setUsage(DynamicDrawUsage)
    const threadColors = new Float32Array(layout.threads.length * 8)
    for (let index = 0; index < layout.threads.length; index += 1) {
      threadColors.set([0.66, 0.8, 0.9, 0.24, 0.8, 0.9, 0.97, 0], index * 8)
    }
    threadGeometry.setAttribute('position', threadPositions)
    threadGeometry.setAttribute('color', new Float32BufferAttribute(threadColors, 4))
    const threads = new LineSegments(threadGeometry, new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
    threads.frustumCulled = false

    const linkCount = layout.links.length / 2
    const linkGeometry = new LineSegmentsGeometry()
    linkGeometry.setPositions(new Float32Array(linkCount * 6))
    linkGeometry.setColors(new Float32Array(linkCount * 6))
    const linkPositions = (linkGeometry.getAttribute('instanceStart') as unknown as { data: InterleavedBuffer }).data
    const linkColors = (linkGeometry.getAttribute('instanceColorStart') as unknown as { data: InterleavedBuffer }).data
    linkPositions.setUsage(DynamicDrawUsage)
    linkColors.setUsage(DynamicDrawUsage)
    const linkMaterial = new LineMaterial({ vertexColors: true, linewidth: 1.3, transparent: true, opacity: 0.58, depthWrite: false })
    const links = new LineSegments2(linkGeometry, linkMaterial)
    links.frustumCulled = false

    const arcCount = pulses > 0 ? Math.max(4, Math.round(pulses / 2)) : 0
    const arcs: Arc[] = Array.from({ length: arcCount }, (_, index) => {
      const geometry = new LineSegmentsGeometry()
      geometry.setPositions(new Float32Array(ARC_SEGMENTS * 6))
      const buffer = (geometry.getAttribute('instanceStart') as unknown as { data: InterleavedBuffer }).data
      buffer.setUsage(DynamicDrawUsage)
      const material = new LineMaterial({ color: 0x4fd8ff, linewidth: 2.2, transparent: true, opacity: 0, depthWrite: false })
      const line = new LineSegments2(geometry, material)
      line.frustumCulled = false
      return { a: 0, b: 1, life: index / arcCount, duration: 5 + random() * 3, lift: 1.2 + random() * 1.2, line, material, buffer }
    })

    const spark = gradientTexture(
      [
        [0, 'rgba(255,255,255,1)'],
        [0.28, 'rgba(150,236,255,0.95)'],
        [0.65, 'rgba(60,190,255,0.32)'],
        [1, 'rgba(60,190,255,0)'],
      ],
      true,
    )
    const runnerGeometry = new BufferGeometry()
    const runnerPositions = new Float32BufferAttribute(new Float32Array(Math.max(arcCount, 1) * 3), 3)
    runnerPositions.setUsage(DynamicDrawUsage)
    runnerGeometry.setAttribute('position', runnerPositions)
    const runners = new Points(
      runnerGeometry,
      new PointsMaterial({ size: 0.58, map: spark, transparent: true, depthWrite: false, color: new Color('#c8f6ff').multiplyScalar(1.8) }),
    )
    const haloGeometry = new BufferGeometry()
    const haloPositions = new Float32BufferAttribute(new Float32Array(layout.count * 3), 3)
    const haloColors = new Float32BufferAttribute(new Float32Array(layout.count * 3), 3)
    haloPositions.setUsage(DynamicDrawUsage)
    haloColors.setUsage(DynamicDrawUsage)
    haloGeometry.setAttribute('position', haloPositions)
    haloGeometry.setAttribute('color', haloColors)
    const halos = new Points(
      haloGeometry,
      new PointsMaterial({
        size: 0.36,
        map: spark,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    )
    halos.frustumCulled = false
    runners.frustumCulled = false
    runners.visible = arcCount > 0

    const beamHeight = center - 0.95 - PLINTH_TOP
    const beamTexture = gradientTexture([
      [0, 'rgba(79,216,255,0.75)'],
      [0.45, 'rgba(79,216,255,0.12)'],
      [1, 'rgba(79,216,255,0.6)'],
    ])
    const beam = new Mesh(
      new CylinderGeometry(0.022, 0.022, beamHeight, 12, 1, true),
      new MeshBasicMaterial({ map: beamTexture, transparent: true, depthWrite: false, color: new Color('#ffffff').multiplyScalar(1.3) }),
    )
    beam.position.y = PLINTH_TOP + beamHeight / 2
    const hazeTexture = gradientTexture([
      [0, 'rgba(79,216,255,0.5)'],
      [0.5, 'rgba(79,216,255,0.08)'],
      [1, 'rgba(79,216,255,0.32)'],
    ])
    const haze = new Mesh(
      new CylinderGeometry(0.16, 0.48, beamHeight, 40, 1, true),
      new MeshBasicMaterial({ map: hazeTexture, transparent: true, depthWrite: false, side: DoubleSide, opacity: 0.16 }),
    )
    haze.position.y = PLINTH_TOP + beamHeight / 2

    const pulseRingMaterial = new MeshBasicMaterial({ color: new Color('#4fd8ff'), transparent: true, depthWrite: false })
    const pulseRing = new Mesh(new RingGeometry(1.15, 1.2, 128), pulseRingMaterial)
    pulseRing.rotation.x = -Math.PI / 2
    pulseRing.position.y = PLINTH_TOP + 0.005

    const orbitMaterial = new MeshBasicMaterial({ color: new Color('#5fd9ff'), transparent: true, opacity: 0.75, depthWrite: false })
    const halo = new Mesh(new TorusGeometry(radius + 0.4, 0.011, 6, 320), orbitMaterial)
    halo.rotation.x = Math.PI / 2
    const halo2 = new Mesh(new TorusGeometry(radius + 0.62, 0.007, 6, 320), orbitMaterial)
    halo2.rotation.set(Math.PI / 2 + 0.09, 0.05, 0)

    return {
      nodes,
      threads,
      threadPositions,
      links,
      linkMaterial,
      linkPositions,
      linkColors,
      arcs,
      runners,
      runnerPositions,
      halos,
      haloPositions,
      haloColors,
      spark,
      beam,
      haze,
      beamTexture,
      hazeTexture,
      pulseRing,
      pulseRingMaterial,
      halo,
      halo2,
      orbitMaterial,
      x: new Float32Array(layout.count),
      y: new Float32Array(layout.count),
      z: new Float32Array(layout.count),
      colors: new Float32Array(layout.count * 3),
      random,
      tint: new Color(),
      from: [0, 0, 0],
      to: [0, 0, 0],
      runner: [0, 0, 0],
    }
  }, [center, layout, pulses, radius])

  useEffect(() => {
    parts.linkMaterial.resolution.set(size.width, size.height)
    for (const arc of parts.arcs) arc.material.resolution.set(size.width, size.height)
  }, [parts, size])

  useEffect(
    () => () => {
      parts.nodes.geometry.dispose()
      ;(parts.nodes.material as MeshBasicMaterial).dispose()
      parts.nodes.dispose()
      parts.threads.geometry.dispose()
      ;(parts.threads.material as LineBasicMaterial).dispose()
      parts.links.geometry.dispose()
      parts.linkMaterial.dispose()
      for (const arc of parts.arcs) {
        arc.line.geometry.dispose()
        arc.material.dispose()
      }
      parts.runners.geometry.dispose()
      ;(parts.runners.material as PointsMaterial).dispose()
      parts.halos.geometry.dispose()
      ;(parts.halos.material as PointsMaterial).dispose()
      parts.spark.dispose()
      parts.beam.geometry.dispose()
      ;(parts.beam.material as MeshBasicMaterial).dispose()
      parts.haze.geometry.dispose()
      ;(parts.haze.material as MeshBasicMaterial).dispose()
      parts.beamTexture.dispose()
      parts.hazeTexture.dispose()
      parts.pulseRing.geometry.dispose()
      parts.pulseRingMaterial.dispose()
      parts.halo.geometry.dispose()
      parts.halo2.geometry.dispose()
      parts.orbitMaterial.dispose()
    },
    [parts],
  )

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    time.current += delta * (reducedMotion ? 0.1 : 1)
    const t = time.current
    const { count, core, r, theta, phase, accent } = layout
    const rotation = t * 0.025
    const front = ((t * 1.6) % (radius + 3.8)) - 1.3
    const matrices = parts.nodes.instanceMatrix.array as Float32Array
    const instanceColors = parts.nodes.instanceColor?.array as Float32Array | undefined
    const tint = parts.tint

    for (let index = 0; index < count; index += 1) {
      const angle = theta[index] + rotation
      const radial = r[index]
      const x = Math.sin(angle) * radial
      const z = -Math.cos(angle) * radial
      let y: number
      let brightness: number
      if (index < core) {
        y = center + 0.05 - 0.62 * (1 - radial / CORE_RADIUS) + 0.07 * Math.sin(t * 0.9 + phase[index] * 6.28)
        brightness = 1.45 + 0.4 * Math.sin(t * 1.5 + phase[index] * 6.28)
      } else {
        const dome = 0.95 * (1 - (radial / radius) ** 2)
        const swirl = Math.sin(angle * 2 + radial * 0.85 - t * 0.32) * 0.32
        const ripple = Math.sin(radial * 1.25 - t * 0.75) * 0.42 * (radial / radius)
        y = center - 0.35 + dome + amplitude * (swirl + ripple) * 0.55 + Math.sin(t * 0.25) * 0.1
        brightness = 0.55 + 0.2 * Math.sin(theta[index] * 3 + t * 0.6)
      }
      const wave = Math.exp(-(((radial - front) / 0.5) ** 2))
      const sparkle = Math.max(0, Math.sin(t * 0.8 + phase[index] * 6.283)) ** 28
      brightness += 2.2 * wave + 1.5 * sparkle
      parts.x[index] = x
      parts.y[index] = y
      parts.z[index] = z
      const haloPosition = parts.haloPositions.array as Float32Array
      haloPosition[index * 3] = x
      haloPosition[index * 3 + 1] = y
      haloPosition[index * 3 + 2] = z
      tint.copy(accent[index] === 2 ? HEART : accent[index] === 1 ? ELECTRIC : CYAN)
      tint.lerp(WHITE, Math.min(Math.max((brightness - 1.3) / 1.4, 0), 0.85))
      tint.multiplyScalar(brightness)
      parts.colors[index * 3] = tint.r
      parts.colors[index * 3 + 1] = tint.g
      parts.colors[index * 3 + 2] = tint.b
      const haloColor = parts.haloColors.array as Float32Array
      const glow = Math.min(0.18 + 0.32 * brightness, 1.1)
      haloColor[index * 3] = tint.r * glow * 0.55
      haloColor[index * 3 + 1] = tint.g * glow * 0.55
      haloColor[index * 3 + 2] = tint.b * glow * 0.55
      if (instanceColors) {
        instanceColors[index * 3] = tint.r
        instanceColors[index * 3 + 1] = tint.g
        instanceColors[index * 3 + 2] = tint.b
      }
      const scale = 0.75 + 0.32 * Math.min(brightness, 2.6)
      const offset = index * 16
      matrices[offset] = scale
      matrices[offset + 1] = 0
      matrices[offset + 2] = 0
      matrices[offset + 3] = 0
      matrices[offset + 4] = 0
      matrices[offset + 5] = scale
      matrices[offset + 6] = 0
      matrices[offset + 7] = 0
      matrices[offset + 8] = 0
      matrices[offset + 9] = 0
      matrices[offset + 10] = scale
      matrices[offset + 11] = 0
      matrices[offset + 12] = x
      matrices[offset + 13] = y
      matrices[offset + 14] = z
      matrices[offset + 15] = 1
    }
    parts.nodes.instanceMatrix.needsUpdate = true
    parts.haloPositions.needsUpdate = true
    parts.haloColors.needsUpdate = true
    if (parts.nodes.instanceColor) parts.nodes.instanceColor.needsUpdate = true

    const threadArray = parts.threadPositions.array as Float32Array
    layout.threads.forEach((node, index) => {
      const offset = index * 6
      threadArray[offset] = parts.x[node]
      threadArray[offset + 1] = parts.y[node]
      threadArray[offset + 2] = parts.z[node]
      threadArray[offset + 3] = parts.x[node]
      threadArray[offset + 4] = threadTop
      threadArray[offset + 5] = parts.z[node]
    })
    parts.threadPositions.needsUpdate = true

    const positions = parts.linkPositions.array as Float32Array
    const colors = parts.linkColors.array as Float32Array
    const links = layout.links
    for (let index = 0; index < links.length; index += 2) {
      const a = links[index]
      const b = links[index + 1]
      const offset = index * 3
      positions[offset] = parts.x[a]
      positions[offset + 1] = parts.y[a]
      positions[offset + 2] = parts.z[a]
      positions[offset + 3] = parts.x[b]
      positions[offset + 4] = parts.y[b]
      positions[offset + 5] = parts.z[b]
      for (let channel = 0; channel < 3; channel += 1) {
        colors[offset + channel] = Math.min(parts.colors[a * 3 + channel] * 0.6, 1.4)
        colors[offset + 3 + channel] = Math.min(parts.colors[b * 3 + channel] * 0.6, 1.4)
      }
    }
    parts.linkPositions.needsUpdate = true
    parts.linkColors.needsUpdate = true

    const runnerArray = parts.runnerPositions.array as Float32Array
    parts.arcs.forEach((arc, index) => {
      arc.life += reducedMotion ? 0 : delta / arc.duration
      if (arc.life >= 1) {
        arc.life = 0
        arc.duration = 5 + parts.random() * 3
        arc.lift = 1.1 + parts.random() * 1.3
        arc.a = core + Math.floor(parts.random() * (count - core))
        let attempts = 0
        do {
          arc.b = core + Math.floor(parts.random() * (count - core))
          attempts += 1
        } while (attempts < 12 && Math.hypot(parts.x[arc.a] - parts.x[arc.b], parts.z[arc.a] - parts.z[arc.b]) < 2.4)
      }
      const ax = parts.x[arc.a]
      const ay = parts.y[arc.a]
      const az = parts.z[arc.a]
      const bx = parts.x[arc.b]
      const by = parts.y[arc.b]
      const bz = parts.z[arc.b]
      const cx = (ax + bx) / 2
      const cy = Math.min(ay, by) - arc.lift
      const cz = (az + bz) / 2
      const point = (s: number, out: number[]) => {
        const k = 1 - s
        out[0] = k * k * ax + 2 * k * s * cx + s * s * bx
        out[1] = k * k * ay + 2 * k * s * cy + s * s * by
        out[2] = k * k * az + 2 * k * s * cz + s * s * bz
      }
      const array = arc.buffer.array as Float32Array
      const { from, to, runner } = parts
      for (let segment = 0; segment < ARC_SEGMENTS; segment += 1) {
        point(segment / ARC_SEGMENTS, from)
        point((segment + 1) / ARC_SEGMENTS, to)
        array.set(from, segment * 6)
        array.set(to, segment * 6 + 3)
      }
      arc.buffer.needsUpdate = true
      arc.material.opacity = Math.sin(Math.PI * arc.life) ** 0.7 * 0.95
      point(Math.min(Math.max((arc.life - 0.12) / 0.76, 0), 1), runner)
      runnerArray.set(runner, index * 3)
    })
    parts.runnerPositions.needsUpdate = true

    const flash = Math.exp(-(((front + 0.2) / 0.45) ** 2))
    parts.pulseRingMaterial.opacity = 0.25 + 0.75 * flash
    parts.pulseRing.scale.setScalar(1 + (1 - flash) * 0.08)
    if (orbit.current) orbit.current.rotation.y = t * 0.02
  })

  return (
    <group>
      <primitive object={parts.beam} />
      <primitive object={parts.haze} />
      <primitive object={parts.pulseRing} />
      <primitive object={parts.threads} />
      <primitive object={parts.links} />
      <primitive object={parts.nodes} />
      <primitive object={parts.halos} />
      {parts.arcs.map((arc, index) => (
        <primitive key={index} object={arc.line} />
      ))}
      <primitive object={parts.runners} />
      <group ref={orbit} position={[0, center - 0.2, 0]}>
        <primitive object={parts.halo} />
        <primitive object={parts.halo2} />
      </group>
    </group>
  )
}
