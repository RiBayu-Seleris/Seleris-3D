import type { Vec3 } from '../../../lib/math'
import type { MaterialKey } from '../../materials/presets'
import type { GeometryBatch } from '../batch'

export interface ColumnSpec {
  readonly position: Vec3
  readonly height: number
  readonly radiusBottom: number
  readonly radiusTop: number
  readonly material: MaterialKey
  readonly base?: MaterialKey
  readonly light?: MaterialKey
}

export function architecturalColumn(batch: GeometryBatch, spec: ColumnSpec): void {
  const [x, y, z] = spec.position
  batch.cylinder(spec.material, spec.radiusTop, spec.radiusBottom, spec.height, [x, y + spec.height / 2, z], 40)
  if (spec.base) {
    const radius = spec.radiusBottom + 0.07
    batch.cylinder(spec.base, radius, radius, 0.14, [x, y + 0.07, z], 40)
  }
  if (spec.light) {
    const radius = spec.radiusBottom + 0.072
    batch.cylinder(spec.light, radius, radius, 0.022, [x, y + 0.152, z], 40)
  }
}
