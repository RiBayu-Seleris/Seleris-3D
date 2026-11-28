import type { MaterialKey } from '../../materials/presets'
import { sidePoint, type GeometryBatch } from '../batch'

export type GlassFacing = 'inward' | 'outward'

export interface GlassPanelSpec {
  readonly material: MaterialKey
  readonly angle: number
  readonly radius: number
  readonly along?: number
  readonly bottom: number
  readonly width: number
  readonly height: number
  readonly facing: GlassFacing
}

export function glassPanel(batch: GeometryBatch, spec: GlassPanelSpec): void {
  const center = sidePoint(spec.angle, spec.radius, spec.along ?? 0, spec.bottom + spec.height / 2)
  const rotation = spec.facing === 'inward' ? -spec.angle : Math.PI - spec.angle
  batch.plane(spec.material, spec.width, spec.height, center, [0, rotation, 0])
}
