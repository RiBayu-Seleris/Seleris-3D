import { BoxGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape, type BufferGeometry } from 'three'
import type { MaterialKey } from '../../materials/presets'
import { composeMatrix, polygonPoints, setPlanarUv, type GeometryBatch } from '../batch'

function setRadialUv(geometry: BufferGeometry, radius: number): void {
  const position = geometry.getAttribute('position')
  const uv = new Float32Array(position.count * 2)
  for (let index = 0; index < position.count; index += 1) {
    uv[index * 2] = 0.5 + position.getX(index) / (radius * 2)
    uv[index * 2 + 1] = 0.5 - position.getZ(index) / (radius * 2)
  }
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
}

export function polygonFloor(
  batch: GeometryBatch,
  material: MaterialKey,
  inradius: number,
  textureRadius: number,
  thickness = 0.3,
): void {
  const geometry = new ExtrudeGeometry(new Shape(polygonPoints(inradius)), {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 1,
  })
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, -thickness, 0)
  setRadialUv(geometry, textureRadius)
  batch.add(material, geometry)
}

export function rectangleFloor(
  batch: GeometryBatch,
  material: MaterialKey,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  top = 0,
  thickness = 0.3,
  metersPerTile = 4,
): void {
  const geometry = new BoxGeometry(x1 - x0, thickness, z1 - z0).toNonIndexed()
  geometry.applyMatrix4(composeMatrix([(x0 + x1) / 2, top - thickness / 2, (z0 + z1) / 2]))
  setPlanarUv(geometry, metersPerTile)
  batch.add(material, geometry)
}
