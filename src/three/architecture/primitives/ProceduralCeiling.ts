import type { MaterialKey } from '../../materials/presets'
import type { GeometryBatch } from '../batch'

export interface CeilingSlot {
  readonly x: number
  readonly width: number
}

export interface CeilingSpec {
  readonly material: MaterialKey
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly thickness: number
  readonly light?: MaterialKey
  readonly slots?: readonly CeilingSlot[]
  readonly slotInset?: number
}

export function proceduralCeiling(batch: GeometryBatch, spec: CeilingSpec): void {
  batch.box(
    spec.material,
    [spec.x1 - spec.x0, spec.thickness, spec.z1 - spec.z0],
    [(spec.x0 + spec.x1) / 2, spec.height + spec.thickness / 2, (spec.z0 + spec.z1) / 2],
  )
  if (!spec.light || !spec.slots) return
  const inset = spec.slotInset ?? 1
  for (const slot of spec.slots) {
    batch.box(
      spec.light,
      [slot.width, 0.02, spec.z1 - spec.z0 - inset * 2],
      [slot.x, spec.height - 0.012, (spec.z0 + spec.z1) / 2],
    )
  }
}
