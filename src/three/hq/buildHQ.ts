import {
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  LatheGeometry,
  Path,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Vec3 } from '../../lib/math'
import { composeMatrix, setPlanarUv, type GeometryBatch } from '../architecture/batch'
import { GALLERY_FRAMES, ROOM, galleryToWorld, type GalleryFrame } from '../architecture/galleries'
import { polar } from '../architecture/plan'
import type { MaterialKey } from '../materials/presets'
import { buildPlinth } from '../scenes/builders'
import {
  DIRECTORY,
  ELEVATOR,
  LOUNGES,
  MEETING_ROOMS,
  PERIMETER_COLUMNS,
  PLANTERS,
  RECEPTION,
  ROOM_HEIGHT,
  UPPER_PLANTERS,
  VOID_COLUMNS,
  WELCOME_WALL,
  type HQLounge,
  type HQRect,
} from './layout'
import { ELEVATOR_DOOR_ANGLE, HQ, HQ_CEILING, HQ_LEVEL_TOPS, levelBase } from './plan'

const SEGMENTS = 120
const ENTRANCE_HALF = 2.5
export const HQ_CROWN = HQ.roof + 0.45 + HQ.domeHeight
export const ELEVATOR_SLOT = (70 * Math.PI) / 180
export const SHAFT_TOP = levelBase(2) + HQ_CEILING

function extrudeFlat(shape: Shape, bottom: number, top: number, segments = SEGMENTS): ExtrudeGeometry {
  const geometry = new ExtrudeGeometry(shape, { depth: top - bottom, bevelEnabled: false, curveSegments: segments })
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, bottom, 0)
  return geometry
}

function annulus(
  batch: GeometryBatch,
  material: MaterialKey,
  inner: number,
  outer: number,
  bottom: number,
  top: number,
  center: readonly [number, number] = [0, 0],
): void {
  const shape = new Shape()
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false)
  const hole = new Path()
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true)
  shape.holes.push(hole)
  const geometry = extrudeFlat(shape, bottom, top)
  geometry.translate(center[0], 0, center[1])
  batch.add(material, geometry)
}

function ring(
  batch: GeometryBatch,
  material: MaterialKey,
  radius: number,
  tube: number,
  y: number,
  center: readonly [number, number] = [0, 0],
): void {
  const geometry = new TorusGeometry(radius, tube, 8, SEGMENTS)
  geometry.rotateX(Math.PI / 2)
  geometry.translate(center[0], y, center[1])
  batch.add(material, geometry)
}

function disk(batch: GeometryBatch, material: MaterialKey, radius: number, y: number, facingUp: boolean): void {
  const geometry = new CircleGeometry(radius, 64)
  geometry.rotateX(facingUp ? -Math.PI / 2 : Math.PI / 2)
  geometry.translate(0, y, 0)
  batch.add(material, geometry)
}

function slabShape(voidRadius: number, elevatorHole: boolean): Shape {
  const shape = new Shape([
    new Vector2(-HQ.halfWidth, -HQ.front),
    new Vector2(HQ.halfWidth, -HQ.front),
    new Vector2(HQ.halfWidth, -HQ.back),
    new Vector2(-HQ.halfWidth, -HQ.back),
  ])
  const hole = new Path()
  hole.absarc(0, 0, voidRadius, 0, Math.PI * 2, true)
  shape.holes.push(hole)
  if (elevatorHole) {
    const shaft = new Path()
    shaft.absarc(ELEVATOR.x, -ELEVATOR.z, ELEVATOR.radius + 0.06, 0, Math.PI * 2, true)
    shape.holes.push(shaft)
  }
  return shape
}

function floorSurface(batch: GeometryBatch, material: MaterialKey, y: number): void {
  const geometry: BufferGeometry = new ShapeGeometry(slabShape(HQ.voidRadius, true), 64)
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, y, 0)
  batch.add(material, setPlanarUv(geometry, 4))
}

type Side = 'south' | 'north' | 'east' | 'west'

interface Span {
  readonly from: number
  readonly to: number
  readonly bottom: number
  readonly top: number
}

interface SideFrame {
  readonly line: number
  readonly outward: number
  readonly inward: number
  readonly horizontal: boolean
  readonly sign: number
}

function sideFrame(side: Side): SideFrame {
  if (side === 'south') return { line: HQ.glassFront, outward: 0, inward: Math.PI, horizontal: true, sign: 1 }
  if (side === 'north') return { line: HQ.glassBack, outward: Math.PI, inward: 0, horizontal: true, sign: -1 }
  if (side === 'east') return { line: HQ.glassSide, outward: Math.PI / 2, inward: -Math.PI / 2, horizontal: false, sign: 1 }
  return { line: -HQ.glassSide, outward: -Math.PI / 2, inward: Math.PI / 2, horizontal: false, sign: -1 }
}

function glassSpan(batch: GeometryBatch, side: Side, span: Span, outer: MaterialKey, inner: MaterialKey): void {
  const { line, outward, inward, horizontal, sign } = sideFrame(side)
  const width = span.to - span.from
  const height = span.top - span.bottom
  if (width <= 0.01 || height <= 0.01) return
  const middle = (span.from + span.to) / 2
  const y = (span.bottom + span.top) / 2
  const at = (offset: number): Vec3 => (horizontal ? [middle, y, line + offset] : [line + offset, y, middle])
  batch.plane(outer, width, height, at(0.01 * sign), [0, outward, 0])
  batch.plane(inner, width, height, at(-0.01 * sign), [0, inward, 0])
}

function mullions(
  batch: GeometryBatch,
  side: Side,
  from: number,
  to: number,
  bottom: number,
  top: number,
  spacing: number,
  skip: (p: number) => boolean,
): void {
  const { line, horizontal } = sideFrame(side)
  const height = top - bottom
  for (let p = from; p <= to + 0.001; p += spacing) {
    if (skip(p)) continue
    batch.box(
      'softSilver',
      horizontal ? [0.07, height, 0.16] : [0.16, height, 0.07],
      horizontal ? [p, bottom + height / 2, line] : [line, bottom + height / 2, p],
    )
  }
}

function transom(batch: GeometryBatch, side: Side, extent: readonly number[], y: number): void {
  const { line, horizontal } = sideFrame(side)
  const length = extent[1] - extent[0]
  const middle = (extent[0] + extent[1]) / 2
  batch.box('softSilver', horizontal ? [length, 0.08, 0.16] : [0.16, 0.08, length], horizontal ? [middle, y, line] : [line, y, middle])
}

function buildFacades(batch: GeometryBatch): void {
  const sides: Side[] = ['south', 'north', 'east', 'west']
  for (const side of sides) {
    const horizontal = side === 'south' || side === 'north'
    const extent = horizontal ? [-HQ.glassSide, HQ.glassSide] : [HQ.glassBack, HQ.glassFront]
    HQ_LEVEL_TOPS.forEach((bottom, level) => {
      const top = bottom + HQ_CEILING
      const ground = level === 0
      const outer: MaterialKey = ground ? 'entranceGlass' : 'facadeGlass'
      const inner: MaterialKey = 'interiorGlass'
      if (ground && side === 'south') {
        transom(batch, side, extent, 3.4)
        glassSpan(batch, side, { from: extent[0], to: -ENTRANCE_HALF, bottom, top }, outer, inner)
        glassSpan(batch, side, { from: ENTRANCE_HALF, to: extent[1], bottom, top }, outer, inner)
        glassSpan(batch, side, { from: -ENTRANCE_HALF, to: ENTRANCE_HALF, bottom: 3.4, top }, outer, inner)
        mullions(batch, side, extent[0], extent[1], bottom, top, 2, (p) => Math.abs(p) < ENTRANCE_HALF + 0.05)
        batch.box('softSilver', [ENTRANCE_HALF * 2 + 0.2, 0.1, 0.2], [0, 3.4, HQ.glassFront])
        for (const x of [-ENTRANCE_HALF, ENTRANCE_HALF]) {
          batch.box('softSilver', [0.1, top - bottom, 0.2], [x, (top + bottom) / 2, HQ.glassFront])
        }
        return
      }
      glassSpan(batch, side, { from: extent[0], to: extent[1], bottom, top }, outer, inner)
      mullions(batch, side, extent[0], extent[1], bottom, top, 2, () => false)
      transom(batch, side, extent, ground ? 3.4 : bottom + HQ_CEILING / 2)
    })
  }
  for (const sign of [-1, 1]) {
    for (let z = HQ.glassBack + 1.6; z <= HQ.glassFront - 1; z += 3.2) {
      batch.box('premiumWhite', [0.9, HQ.roof - 0.3, 0.12], [sign * (HQ.glassSide + 0.5), (HQ.roof - 0.3) / 2, z])
    }
  }
}

function buildBands(batch: GeometryBatch): void {
  const width = HQ.halfWidth * 2
  const depth = HQ.front - HQ.back
  const centerZ = (HQ.front + HQ.back) / 2
  const band = (y0: number, y1: number, material: MaterialKey, entranceGap = false) => {
    const h = y1 - y0
    const y = (y0 + y1) / 2
    if (entranceGap) {
      const gap = ENTRANCE_HALF + 0.6
      const segment = HQ.halfWidth - gap
      for (const sign of [-1, 1]) batch.box(material, [segment + 0.02, h, 0.5], [sign * (gap + segment / 2), y, HQ.front - 0.23])
    } else {
      batch.box(material, [width + 0.04, h, 0.5], [0, y, HQ.front - 0.23])
    }
    batch.box(material, [width + 0.04, h, 0.5], [0, y, HQ.back + 0.23])
    batch.box(material, [0.5, h, depth], [HQ.halfWidth - 0.23, y, centerZ])
    batch.box(material, [0.5, h, depth], [-HQ.halfWidth + 0.23, y, centerZ])
  }
  band(-0.05, 0.45, 'stone', true)
  for (const level of [1, 2]) band(HQ_LEVEL_TOPS[level] - 0.95, HQ_LEVEL_TOPS[level] + 0.15, 'premiumWhite')
  band(HQ.roof - 0.6, HQ.parapetTop, 'premiumWhite')
  const lineY = HQ.roof - 0.66
  batch.box('cyanEmission', [width - 0.6, 0.03, 0.03], [0, lineY, HQ.front + 0.03])
  batch.box('cyanEmission', [width - 0.6, 0.03, 0.03], [0, lineY, HQ.back - 0.03])
  batch.box('cyanEmission', [0.03, 0.03, depth - 0.6], [HQ.halfWidth + 0.03, lineY, centerZ])
  batch.box('cyanEmission', [0.03, 0.03, depth - 0.6], [-HQ.halfWidth - 0.03, lineY, centerZ])
}

function buildFloors(batch: GeometryBatch): void {
  batch.add('galleryFloor', setPlanarUv(extrudeFlat(slabShape(HQ.voidRadius + 0.2, false), -0.3, 0, 64), 4))
  const floor = new CircleGeometry(HQ.voidRadius + 0.2, 120)
  floor.rotateX(-Math.PI / 2)
  const position = floor.getAttribute('position')
  const uv = new Float32Array(position.count * 2)
  for (let index = 0; index < position.count; index += 1) {
    uv[index * 2] = 0.5 + position.getX(index) / (16.2 * 2)
    uv[index * 2 + 1] = 0.5 - position.getZ(index) / (16.2 * 2)
  }
  floor.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  batch.add('atriumFloor', floor)
  for (const level of [1, 2]) {
    const top = HQ_LEVEL_TOPS[level]
    batch.add('galleryWhite', extrudeFlat(slabShape(HQ.voidRadius, true), top - HQ.slab, top - 0.05, 64))
    floorSurface(batch, 'galleryFloor', top)
  }
  batch.add('galleryWhite', extrudeFlat(slabShape(HQ.voidRadius, false), HQ.roof - HQ.slab, HQ.roof - HQ.slab + 0.05, 64))
  batch.add('roof', extrudeFlat(slabShape(HQ.voidRadius, false), HQ.roof - HQ.slab + 0.05, HQ.roof, 64))
}

function buildColumns(batch: GeometryBatch): void {
  for (const column of VOID_COLUMNS) {
    batch.cylinder('galleryWhite', column.radius, column.radius, HQ.roof, [column.x, HQ.roof / 2, column.z], 32)
  }
  for (const column of PERIMETER_COLUMNS) {
    batch.cylinder('galleryWhite', column.radius, column.radius, HQ_CEILING, [column.x, HQ_CEILING / 2, column.z], 24)
  }
}

function buildBalconies(batch: GeometryBatch): void {
  for (const level of [1, 2]) {
    const top = HQ_LEVEL_TOPS[level]
    annulus(batch, 'galleryWhite', HQ.voidRadius - 0.04, HQ.voidRadius + 0.36, top - 1.0, top + 0.06)
    annulus(batch, 'clearGlass', HQ.voidRadius, HQ.voidRadius + 0.05, top + 0.06, top + 1.12)
    ring(batch, 'softSilver', HQ.voidRadius + 0.03, 0.035, top + 1.14)
    ring(batch, 'cyanEmission', HQ.voidRadius - 0.05, 0.016, top - 1.02)
    ring(batch, 'whiteEmission', (HQ.voidRadius + HQ.square) / 2, 0.03, top + HQ_CEILING - 0.02)
  }
}

function faceHalfLength(frame: GalleryFrame): number {
  return Math.abs(Math.cos(frame.angle)) > 0.5 ? HQ.square : HQ.square - HQ.wallThickness
}

function roomBox(batch: GeometryBatch, frame: GalleryFrame, material: MaterialKey, size: Vec3, center: Vec3): void {
  if (size[0] <= 0.001 || size[1] <= 0.001 || size[2] <= 0.001) return
  batch.box(material, size, galleryToWorld(frame, center[0], center[1], center[2]), [0, -frame.angle, 0])
}

function buildRoom(batch: GeometryBatch, frame: GalleryFrame): void {
  const { left, right } = frame
  const depth = ROOM.depth
  const h = ROOM.height
  const t = HQ.wallThickness
  const door = ROOM.vestibuleHalfWidth
  const face = faceHalfLength(frame)
  roomBox(batch, frame, 'galleryWall', [t, h, depth + t], [left - t / 2, h / 2, -depth / 2 + t / 2])
  roomBox(batch, frame, 'galleryWall', [t, h, depth + t], [right + t / 2, h / 2, -depth / 2 + t / 2])
  roomBox(batch, frame, 'galleryWall', [-door - (left - t), h, t], [(left - t - door) / 2, h / 2, t / 2])
  roomBox(batch, frame, 'galleryWall', [right + t - door, h, t], [(right + t + door) / 2, h / 2, t / 2])
  roomBox(batch, frame, 'galleryWall', [door * 2, h - HQ.doorHeight, t], [0, (h + HQ.doorHeight) / 2, t / 2])
  roomBox(batch, frame, 'galleryWall', [left - t + face, h, t], [(-face + left - t) / 2, h / 2, t / 2])
  roomBox(batch, frame, 'galleryWall', [face - right - t, h, t], [(face + right + t) / 2, h / 2, t / 2])
  if (frame.id !== 'future') {
    roomBox(batch, frame, 'galleryWall', [right - left, h, 0.12], [(left + right) / 2, h / 2, -depth + 0.07])
  }
  const span = right - left
  for (const ratio of [0.28, 0.72]) {
    roomBox(batch, frame, 'whiteEmission', [0.16, 0.02, depth - 2.2], [left + span * ratio, h - 0.012, -depth / 2])
  }
  for (const x of [left + 0.03, right - 0.03]) {
    roomBox(batch, frame, 'whiteEmission', [0.04, 0.02, depth - 0.4], [x, 0.012, -depth / 2])
  }
  roomBox(batch, frame, 'cyanEmission', [door * 2 - 0.4, 0.03, 0.02], [0, HQ.doorHeight + 0.12, t + 0.012])
  if (frame.id === 'innovation') {
    const geometry = new BoxGeometry(span, 0.02, depth).toNonIndexed()
    const [x, y, z] = galleryToWorld(frame, (left + right) / 2, 0.01, -depth / 2)
    geometry.applyMatrix4(composeMatrix([x, y, z], [0, -frame.angle, 0]))
    batch.add('innovationFloor', setPlanarUv(geometry, 4))
  }
}

function buildUpperFloors(batch: GeometryBatch): void {
  for (const frame of GALLERY_FRAMES) buildRoom(batch, frame)
  for (const level of [1, 2]) {
    const base = levelBase(level)
    const z = -(HQ.square - HQ.wallThickness / 2)
    batch.box('galleryWall', [HQ.square * 2, HQ_CEILING, HQ.wallThickness], [0, base + HQ_CEILING / 2, z])
    batch.box('cyanEmission', [HQ.square * 2 - 1, 0.03, 0.02], [0, base + 0.6, z + HQ.wallThickness / 2 + 0.012])
    UPPER_PLANTERS.forEach((pot, index) => planter(batch, pot.x, pot.z, level * 3 + index, base))
  }
}

function buildSkylight(batch: GeometryBatch): void {
  annulus(batch, 'premiumWhite', HQ.voidRadius - 0.2, HQ.voidRadius + 0.8, HQ.roof - 0.05, HQ.roof + 0.45)
  ring(batch, 'cyanEmission', HQ.voidRadius - 0.22, 0.02, HQ.roof - 0.08)
  const profile = (offset: number) =>
    Array.from({ length: 10 }, (_, index) => {
      const t = index / 9
      const radius = 3.2 + (HQ.voidRadius + 0.3 - 3.2) * Math.cos((t * Math.PI) / 2)
      const y = HQ.roof + 0.45 + HQ.domeHeight * Math.sin((t * Math.PI) / 2)
      return new Vector2(radius + offset, y + offset * 0.4)
    })
  batch.add('drumGlass', new LatheGeometry(profile(0), 24, 0, Math.PI * 2), undefined, { flat: true })
  batch.add('interiorGlassBack', new LatheGeometry(profile(-0.06), 24, 0, Math.PI * 2), undefined, { flat: true })
  for (let index = 0; index < 12; index += 1) {
    const angle = (index * Math.PI) / 6
    const points = profile(0.08).map((point) => new Vector3(...polar(point.x, angle, point.y)))
    batch.add('softSilver', new TubeGeometry(new CatmullRomCurve3(points), 30, 0.08, 8, false))
  }
  annulus(batch, 'premiumWhite', 3.2, 3.9, HQ_CROWN - 0.15, HQ_CROWN + 0.3)
  ring(batch, 'cyanEmission', 3.22, 0.02, HQ_CROWN - 0.18)
  disk(batch, 'drumGlass', 3.22, HQ_CROWN + 0.22, true)
  disk(batch, 'interiorGlass', 3.22, HQ_CROWN + 0.2, false)
}

function buildPavilion(batch: GeometryBatch): void {
  const { x0, x1, z0, z1, height } = HQ.pavilion
  const bottom = HQ.roof
  const top = bottom + height
  const y = bottom + height / 2
  const glass = (position: Vec3, width: number, rotation: number, inward: number) => {
    batch.plane('drumGlass', width, height, position, [0, rotation, 0])
    batch.plane('interiorGlass', width, height, position, [0, inward, 0])
  }
  glass([(x0 + x1) / 2, y, z1 + 0.01], x1 - x0, 0, Math.PI)
  glass([(x0 + x1) / 2, y, z0 - 0.01], x1 - x0, Math.PI, 0)
  glass([x1 + 0.01, y, (z0 + z1) / 2], z1 - z0, Math.PI / 2, -Math.PI / 2)
  glass([x0 - 0.01, y, (z0 + z1) / 2], z1 - z0, -Math.PI / 2, Math.PI / 2)
  for (let x = x0; x <= x1 + 0.001; x += 2) {
    batch.box('softSilver', [0.08, height, 0.16], [x, y, z1])
    batch.box('softSilver', [0.08, height, 0.16], [x, y, z0])
  }
  for (let z = z0 + 2.5; z < z1 - 0.1; z += 2.5) {
    batch.box('softSilver', [0.16, height, 0.08], [x0, y, z])
    batch.box('softSilver', [0.16, height, 0.08], [x1, y, z])
  }
  batch.box('premiumWhite', [x1 - x0 + 0.8, 0.6, z1 - z0 + 0.8], [(x0 + x1) / 2, top + 0.3, (z0 + z1) / 2])
  batch.box('cyanEmission', [x1 - x0 + 0.2, 0.03, 0.03], [(x0 + x1) / 2, top - 0.02, z1 + 0.42])
}

function buildEntrance(batch: GeometryBatch): void {
  const depth = HQ.canopyFront - HQ.front
  batch.box('premiumWhite', [HQ.canopyHalfWidth * 2, 0.42, depth + 0.6], [0, HQ.canopyY + 0.21, HQ.front + depth / 2 - 0.3])
  batch.plane('galleryWhite', HQ.canopyHalfWidth * 2 - 0.04, depth + 0.56, [0, HQ.canopyY - 0.004, HQ.front + depth / 2 - 0.3], [
    Math.PI / 2,
    0,
    0,
  ])
  batch.box('cyanEmission', [HQ.canopyHalfWidth * 2 - 0.6, 0.02, 0.05], [0, HQ.canopyY - 0.012, HQ.canopyFront - 0.35])
  for (const x of [-HQ.canopyHalfWidth + 1.5, HQ.canopyHalfWidth - 1.5]) {
    batch.cylinder('softSilver', 0.2, 0.2, HQ.canopyY, [x, HQ.canopyY / 2, HQ.canopyFront - 0.9], 24)
  }
  for (let x = -8; x <= 8; x += 4) batch.cylinder('whiteEmission', 0.16, 0.16, 0.02, [x, HQ.canopyY - 0.012, HQ.front + 2.6], 24)
}

function buildPartitions(batch: GeometryBatch): void {
  const z = HQ.smiWallZ
  for (const sign of [-1, 1]) {
    const from = HQ.smiHalfWidth
    const to = HQ.glassSide
    const width = to - from
    const center = sign * (from + width / 2)
    batch.box('frostedGlass', [width, HQ_CEILING - 0.1, 0.06], [center, (HQ_CEILING - 0.1) / 2, z])
    batch.box('softSilver', [width, 0.08, 0.12], [center, 0.04, z])
    batch.box('softSilver', [width, 0.1, 0.12], [center, HQ_CEILING - 0.05, z])
    for (let x = from + 2.6; x < to - 0.2; x += 2.6) batch.box('softSilver', [0.06, HQ_CEILING, 0.12], [sign * x, HQ_CEILING / 2, z])
  }
}

function buildFeatureWall(batch: GeometryBatch): void {
  const z = HQ.smiWallZ
  batch.box('galleryWhite', [HQ.smiCenterHalfWidth * 2, HQ_CEILING, 0.3], [0, HQ_CEILING / 2, z])
  for (const sign of [-1, 1]) {
    const width = HQ.smiHalfWidth - HQ.smiCenterHalfWidth
    batch.box('wood', [width, HQ_CEILING, 0.32], [sign * (HQ.smiCenterHalfWidth + width / 2), HQ_CEILING / 2, z])
    batch.box('softSilver', [0.06, HQ_CEILING, 0.36], [sign * HQ.smiCenterHalfWidth, HQ_CEILING / 2, z])
    batch.box('softSilver', [0.06, HQ_CEILING, 0.36], [sign * HQ.smiHalfWidth, HQ_CEILING / 2, z])
  }
  for (let x = -8.8; x <= 8.81; x += 2.2) batch.cylinder('whiteEmission', 0.09, 0.09, 0.02, [x, HQ_CEILING - 0.012, z + 1.1], 20)
  const desk = RECEPTION
  const cx = (desk.x0 + desk.x1) / 2
  const cz = (desk.z0 + desk.z1) / 2
  const dw = desk.x1 - desk.x0
  const dd = desk.z1 - desk.z0
  batch.box('wood', [dw, 1.05, dd], [cx, 0.525, cz])
  batch.box('stone', [dw + 0.2, 0.06, dd + 0.2], [cx, 1.08, cz])
  batch.box('cyanEmission', [dw - 0.3, 0.02, 0.02], [cx, 0.12, desk.z1 + 0.01])
}

function buildWelcomeWall(batch: GeometryBatch): void {
  const wall = WELCOME_WALL
  const cz = (wall.z0 + wall.z1) / 2
  batch.box('galleryWhite', [wall.x1 - wall.x0, HQ_CEILING, wall.z1 - wall.z0], [(wall.x0 + wall.x1) / 2, HQ_CEILING / 2, cz])
  batch.box('cyanEmission', [0.02, 0.03, wall.z1 - wall.z0 - 0.8], [wall.x1 + 0.01, 0.6, cz])
  for (let z = wall.z0 + 1; z <= wall.z1 - 0.99; z += 2) {
    batch.cylinder('whiteEmission', 0.09, 0.09, 0.02, [wall.x1 + 1.1, HQ_CEILING - 0.012, z], 20)
  }
}

export function shaftTheta(): { start: number; length: number } {
  const door = Math.PI - ELEVATOR_DOOR_ANGLE
  return { start: door + ELEVATOR_SLOT / 2, length: Math.PI * 2 - ELEVATOR_SLOT }
}

function buildElevator(batch: GeometryBatch): void {
  const { x, z, radius } = ELEVATOR
  const center: [number, number] = [x, z]
  const theta = shaftTheta()
  const shaft = new CylinderGeometry(radius, radius, SHAFT_TOP, 64, 1, true, theta.start, theta.length)
  shaft.translate(x, SHAFT_TOP / 2, z)
  batch.add('clearGlass', shaft)
  for (const y of [0.03, HQ_LEVEL_TOPS[1], HQ_LEVEL_TOPS[2], SHAFT_TOP - 0.05]) ring(batch, 'softSilver', radius, 0.05, y, center)
  for (const offset of [ELEVATOR_SLOT / 2, -ELEVATOR_SLOT / 2, Math.PI * 0.62, -Math.PI * 0.62]) {
    const [px, , pz] = polar(radius, ELEVATOR_DOOR_ANGLE + offset)
    batch.cylinder('softSilver', 0.06, 0.06, SHAFT_TOP, [x + px, SHAFT_TOP / 2, z + pz], 12)
  }
  for (const level of [0, 1, 2]) {
    const [sx, , sz] = polar(radius + 0.35, ELEVATOR_DOOR_ANGLE)
    batch.box('softSilver', [1.9, 0.03, 0.7], [x + sx, levelBase(level) + 0.015, z + sz], [0, -ELEVATOR_DOOR_ANGLE, 0])
    const [lx, , lz] = polar(radius + 0.02, ELEVATOR_DOOR_ANGLE)
    batch.box('cyanEmission', [1.6, 0.03, 0.02], [x + lx, levelBase(level) + 2.85, z + lz], [0, -ELEVATOR_DOOR_ANGLE, 0])
  }
  const sign = DIRECTORY
  const sx = (sign.x0 + sign.x1) / 2
  const sz = (sign.z0 + sign.z1) / 2
  batch.box('premiumWhite', [sign.x1 - sign.x0, 2.5, sign.z1 - sign.z0], [sx, 1.25, sz])
  batch.box('cyanEmission', [sign.x1 - sign.x0 - 0.2, 0.025, 0.02], [sx, 2.32, sign.z1 + 0.01])
}

function lounge(batch: GeometryBatch, place: HQLounge): void {
  const matrix = composeMatrix([place.x, 0, place.z], [0, place.alongX ? 0 : Math.PI / 2, 0])
  const part = (material: MaterialKey, size: Vec3, position: Vec3) => {
    const geometry = new BoxGeometry(size[0], size[1], size[2])
    geometry.translate(position[0], position[1], position[2])
    batch.add(material, geometry, matrix)
  }
  for (const side of [-1, 1]) {
    const z = side * 1.45
    part('fabric', [2.5, 0.42, 0.86], [0, 0.21, z])
    part('fabric', [2.5, 0.48, 0.2], [0, 0.66, z + side * 0.33])
    for (const end of [-1, 1]) part('fabric', [0.18, 0.62, 0.86], [end * 1.16, 0.31, z])
  }
  part('stone', [1.1, 0.34, 0.5], [0, 0.17, 0])
  part('wood', [1.35, 0.06, 0.75], [0, 0.37, 0])
}

function planter(batch: GeometryBatch, x: number, z: number, seed: number, base = 0): void {
  batch.cylinder('stone', 0.5, 0.4, 0.8, [x, base + 0.4, z], 32)
  const blobs: readonly [number, number, number, number][] = [
    [0, 1.25, 0, 0.6],
    [0.28, 1.6, 0.12, 0.42],
    [-0.24, 1.55, -0.16, 0.4],
    [0.05, 1.95, -0.05, 0.3],
  ]
  blobs.forEach(([dx, y, dz, radius], index) => {
    const geometry = new IcosahedronGeometry(radius, 1)
    geometry.rotateY(seed * 1.7 + index)
    geometry.translate(x + dx, base + y, z + dz)
    batch.add('foliage', geometry)
  })
}

function meetingRoom(batch: GeometryBatch, room: HQRect): void {
  const east = room.x0 > 0
  const inner = east ? room.x0 : room.x1
  const cx = (room.x0 + room.x1) / 2
  const cz = (room.z0 + room.z1) / 2
  const width = room.x1 - room.x0
  const depth = room.z1 - room.z0
  const h = ROOM_HEIGHT
  batch.box('galleryWhite', [width, 0.24, depth], [cx, h + 0.12, cz])
  batch.box('whiteEmission', [width - 2.4, 0.02, 0.12], [cx, h - 0.012, cz])
  const glassWall = (size: Vec3, position: Vec3) => {
    batch.box('clearGlass', size, position)
    const band: Vec3 = [Math.max(size[0] - 0.02, 0.07), 0.62, Math.max(size[2] - 0.02, 0.07)]
    batch.box('frostedGlass', band, [position[0], 1.32, position[2]])
  }
  glassWall([0.05, h, depth], [inner, h / 2, cz])
  glassWall([width, h, 0.05], [cx, h / 2, room.z0])
  glassWall([width, h, 0.05], [cx, h / 2, room.z1])
  for (const z of [room.z0, room.z1]) {
    batch.box('softSilver', [0.08, h, 0.08], [inner, h / 2, z])
    for (let x = inner + (east ? 2.9 : -2.9); east ? x < room.x1 - 0.5 : x > room.x0 + 0.5; x += east ? 2.9 : -2.9) {
      batch.box('softSilver', [0.06, h, 0.08], [x, h / 2, z])
    }
  }
  for (let z = room.z0 + 3; z < room.z1 - 0.5; z += 3) batch.box('softSilver', [0.08, h, 0.06], [inner, h / 2, z])
  batch.box('wood', [1.3, 0.06, 4.4], [cx, 0.76, cz])
  batch.box('stone', [0.5, 0.73, 3.2], [cx, 0.365, cz])
  for (const side of [-1, 1]) {
    for (const offset of [-1.4, 0, 1.4]) {
      const x = cx + side * 1.05
      batch.box('fabric', [0.5, 0.48, 0.5], [x, 0.24, cz + offset])
      batch.box('fabric', [0.08, 0.5, 0.5], [x + side * 0.27, 0.73, cz + offset])
    }
  }
}

function buildCeilingLights(batch: GeometryBatch): void {
  for (const x of [-7, -2.5, 2.5, 7]) batch.box('whiteEmission', [0.14, 0.02, 15], [x, HQ_CEILING - 0.012, 25.5])
  for (let x = -28; x <= 28.01; x += 4) {
    for (let z = -12; z <= 32.01; z += 4) {
      if (Math.hypot(x, z) < HQ.voidRadius + 1.6) continue
      if (Math.abs(x) < 8.5 && z > 16.5) continue
      if (Math.hypot(x - ELEVATOR.x, z - ELEVATOR.z) < ELEVATOR.radius + 0.8) continue
      if (MEETING_ROOMS.some((room) => x > room.x0 - 0.5 && x < room.x1 + 0.5 && z > room.z0 - 0.5 && z < room.z1 + 0.5)) continue
      batch.cylinder('whiteEmission', 0.13, 0.13, 0.02, [x, HQ_CEILING - 0.012, z], 20)
    }
  }
}

function buildFurniture(batch: GeometryBatch): void {
  for (const place of LOUNGES) lounge(batch, place)
  for (const room of MEETING_ROOMS) meetingRoom(batch, room)
  PLANTERS.forEach((pot, index) => planter(batch, pot.x, pot.z, index))
  buildCeilingLights(batch)
}

export function buildHQ(batch: GeometryBatch): void {
  buildFloors(batch)
  buildFacades(batch)
  buildBands(batch)
  buildColumns(batch)
  buildBalconies(batch)
  buildUpperFloors(batch)
  buildSkylight(batch)
  buildPavilion(batch)
  buildEntrance(batch)
  buildPartitions(batch)
  buildFeatureWall(batch)
  buildWelcomeWall(batch)
  buildElevator(batch)
  buildFurniture(batch)
  buildPlinth(batch)
}
