import type { Vec3 } from '../../../lib/math'
import type { MaterialKey } from '../../materials/presets'
import type { GeometryBatch } from '../batch'

export function lightStrip(batch: GeometryBatch, material: MaterialKey, from: Vec3, to: Vec3, thickness = 0.035): void {
  batch.beam(material, from, to, thickness, thickness)
}

export function lightRing(
  batch: GeometryBatch,
  material: MaterialKey,
  inradius: number,
  y: number,
  width: number,
  height = 0.03,
): void {
  batch.polygonRing(material, inradius, inradius + width, y, y + height)
}
