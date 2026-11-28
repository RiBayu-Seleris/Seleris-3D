import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../../lib/math'
import type { MaterialKey } from '../materials/presets'
import { HALF_SIDE_ANGLE, SIDE_ANGLE, SIDES, circumradius, polar } from './plan'

const KEPT_ATTRIBUTES = new Set(['position', 'normal', 'uv'])
const scratchPosition = new Vector3()
const scratchQuaternion = new Quaternion()
const scratchScale = new Vector3(1, 1, 1)
const scratchEuler = new Euler()

export function composeMatrix(position: Vec3, rotation: Vec3 = [0, 0, 0], order: 'XYZ' | 'YXZ' = 'YXZ'): Matrix4 {
  scratchEuler.set(rotation[0], rotation[1], rotation[2], order)
  scratchQuaternion.setFromEuler(scratchEuler)
  scratchPosition.set(position[0], position[1], position[2])
  return new Matrix4().compose(scratchPosition, scratchQuaternion, scratchScale)
}

export function sidePoint(angle: number, radius: number, along: number, y: number): Vec3 {
  const base = polar(radius, angle, y)
  return [base[0] + Math.cos(angle) * along, y, base[2] + Math.sin(angle) * along]
}

export function polygonPoints(inradius: number): Vector2[] {
  const radius = circumradius(inradius)
  return Array.from({ length: SIDES }, (_, index) => {
    const angle = HALF_SIDE_ANGLE + index * SIDE_ANGLE
    return new Vector2(Math.sin(angle) * radius, Math.cos(angle) * radius)
  })
}

export function setPlanarUv(geometry: BufferGeometry, metersPerTile: number): BufferGeometry {
  const position = geometry.getAttribute('position')
  const uv = new Float32Array(position.count * 2)
  for (let index = 0; index < position.count; index += 1) {
    uv[index * 2] = position.getX(index) / metersPerTile
    uv[index * 2 + 1] = -position.getZ(index) / metersPerTile
  }
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return geometry
}

export interface BatchOptions {
  readonly flat?: boolean
}

export class GeometryBatch {
  private readonly parts = new Map<MaterialKey, BufferGeometry[]>()

  add(material: MaterialKey, geometry: BufferGeometry, matrix?: Matrix4, options: BatchOptions = {}): void {
    const prepared = geometry.index ? geometry.toNonIndexed() : geometry
    if (prepared !== geometry) geometry.dispose()
    for (const name of Object.keys(prepared.attributes)) {
      if (!KEPT_ATTRIBUTES.has(name)) prepared.deleteAttribute(name)
    }
    if (!prepared.getAttribute('uv')) {
      prepared.setAttribute('uv', new Float32BufferAttribute(new Float32Array(prepared.getAttribute('position').count * 2), 2))
    }
    if (matrix) prepared.applyMatrix4(matrix)
    if (options.flat || !prepared.getAttribute('normal')) prepared.computeVertexNormals()
    const list = this.parts.get(material)
    if (list) list.push(prepared)
    else this.parts.set(material, [prepared])
  }

  box(material: MaterialKey, size: Vec3, position: Vec3, rotation: Vec3 = [0, 0, 0]): void {
    if (size[0] <= 0.0001 || size[1] <= 0.0001 || size[2] <= 0.0001) return
    this.add(material, new BoxGeometry(size[0], size[1], size[2]), composeMatrix(position, rotation))
  }

  sideBox(material: MaterialKey, angle: number, radius: number, along: number, bottom: number, size: Vec3): void {
    const center = sidePoint(angle, radius, along, bottom + size[1] / 2)
    this.box(material, size, center, [0, -angle, 0])
  }

  plane(material: MaterialKey, width: number, height: number, position: Vec3, rotation: Vec3 = [0, 0, 0]): void {
    this.add(material, new PlaneGeometry(width, height), composeMatrix(position, rotation))
  }

  beam(material: MaterialKey, from: Vec3, to: Vec3, width: number, depth: number, up: Vec3 = [0, 1, 0]): void {
    const start = new Vector3(...from)
    const end = new Vector3(...to)
    const length = start.distanceTo(end)
    if (length < 0.0001) return
    const forward = end.clone().sub(start).normalize()
    const upward = new Vector3(...up)
    const side = new Vector3().crossVectors(upward, forward)
    if (side.lengthSq() < 0.000001) side.set(1, 0, 0)
    side.normalize()
    const normal = new Vector3().crossVectors(forward, side).normalize()
    const matrix = new Matrix4().makeBasis(side, normal, forward)
    matrix.setPosition(start.add(end).multiplyScalar(0.5))
    this.add(material, new BoxGeometry(width, depth, length), matrix)
  }

  cylinder(
    material: MaterialKey,
    radiusTop: number,
    radiusBottom: number,
    height: number,
    position: Vec3,
    segments = 32,
  ): void {
    this.add(material, new CylinderGeometry(radiusTop, radiusBottom, height, segments, 1), composeMatrix(position))
  }

  polygonRing(material: MaterialKey, innerInradius: number, outerInradius: number, bottom: number, top: number): void {
    const shape = new Shape(polygonPoints(outerInradius))
    shape.holes.push(new Shape(polygonPoints(innerInradius)))
    this.extrude(material, shape, bottom, top)
  }

  polygonSlab(material: MaterialKey, inradius: number, bottom: number, top: number): void {
    this.extrude(material, new Shape(polygonPoints(inradius)), bottom, top)
  }

  lathe(material: MaterialKey, profile: readonly Vector2[], flat = true): void {
    this.add(material, new LatheGeometry([...profile], SIDES, HALF_SIDE_ANGLE, Math.PI * 2), undefined, { flat })
  }

  build(): Map<MaterialKey, BufferGeometry> {
    const merged = new Map<MaterialKey, BufferGeometry>()
    for (const [material, list] of this.parts) {
      const geometry = list.length === 1 ? list[0] : mergeGeometries(list, false)
      if (!geometry) continue
      if (list.length > 1) for (const part of list) part.dispose()
      geometry.computeBoundingSphere()
      geometry.computeBoundingBox()
      merged.set(material, geometry)
    }
    this.parts.clear()
    return merged
  }

  private extrude(material: MaterialKey, shape: Shape, bottom: number, top: number): void {
    const geometry = new ExtrudeGeometry(shape, { depth: top - bottom, bevelEnabled: false, curveSegments: 1 })
    geometry.rotateX(-Math.PI / 2)
    geometry.translate(0, bottom, 0)
    this.add(material, geometry)
  }
}
