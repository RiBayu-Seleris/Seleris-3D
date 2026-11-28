import type { MaterialKey } from '../../materials/presets'
import type { GeometryBatch } from '../batch'

export interface FrameSpec {
  readonly angle: number
  readonly radius: number
  readonly along?: number
  readonly bottom?: number
  readonly width: number
  readonly height: number
  readonly depth: number
  readonly lining: MaterialKey
  readonly liningThickness: number
  readonly light?: MaterialKey
  readonly lightFace?: number
  readonly lightGap?: number
  readonly lightWidth?: number
}

export function architecturalFrame(batch: GeometryBatch, spec: FrameSpec): void {
  const along = spec.along ?? 0
  const bottom = spec.bottom ?? 0
  const t = spec.liningThickness
  batch.sideBox(spec.lining, spec.angle, spec.radius, along - spec.width / 2 + t / 2, bottom, [t, spec.height, spec.depth])
  batch.sideBox(spec.lining, spec.angle, spec.radius, along + spec.width / 2 - t / 2, bottom, [t, spec.height, spec.depth])
  batch.sideBox(spec.lining, spec.angle, spec.radius, along, bottom + spec.height - t, [spec.width, t, spec.depth])
  if (!spec.light || spec.lightFace === undefined) return
  const gap = spec.lightGap ?? 0.08
  const width = spec.lightWidth ?? 0.045
  const face = spec.lightFace - 0.012
  const outer = spec.width / 2 + gap + width / 2
  batch.sideBox(spec.light, spec.angle, face, along - outer, bottom, [width, spec.height + gap + width, 0.02])
  batch.sideBox(spec.light, spec.angle, face, along + outer, bottom, [width, spec.height + gap + width, 0.02])
  batch.sideBox(spec.light, spec.angle, face, along, bottom + spec.height + gap, [spec.width + gap * 2 + width * 2, width, 0.02])
}
