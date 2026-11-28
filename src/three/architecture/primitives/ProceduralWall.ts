import { clamp } from '../../../lib/math'
import type { MaterialKey } from '../../materials/presets'
import type { GeometryBatch } from '../batch'

export interface WallOpening {
  readonly center: number
  readonly width: number
  readonly bottom: number
  readonly top: number
}

export interface WallSpec {
  readonly material: MaterialKey
  readonly angle: number
  readonly radius: number
  readonly width: number
  readonly height: number
  readonly thickness: number
  readonly bottom?: number
  readonly along?: number
  readonly openings?: readonly WallOpening[]
}

export function proceduralWall(batch: GeometryBatch, spec: WallSpec): void {
  const bottom = spec.bottom ?? 0
  const top = bottom + spec.height
  const half = spec.width / 2
  const along = spec.along ?? 0
  const openings = (spec.openings ?? []).map((opening) => ({
    left: clamp(opening.center - opening.width / 2, -half, half),
    right: clamp(opening.center + opening.width / 2, -half, half),
    bottom: opening.bottom,
    top: opening.top,
  }))
  const edges = [...new Set([-half, half, ...openings.flatMap((opening) => [opening.left, opening.right])])].sort(
    (a, b) => a - b,
  )
  for (let index = 0; index < edges.length - 1; index += 1) {
    const left = edges[index]
    const right = edges[index + 1]
    if (right - left < 0.001) continue
    const middle = (left + right) / 2
    const cuts = openings
      .filter((opening) => opening.left <= middle && opening.right >= middle)
      .sort((a, b) => a.bottom - b.bottom)
    let cursor = bottom
    const emit = (from: number, to: number) =>
      batch.sideBox(spec.material, spec.angle, spec.radius, along + middle, from, [right - left, to - from, spec.thickness])
    for (const cut of cuts) {
      if (cut.bottom > cursor) emit(cursor, cut.bottom)
      cursor = Math.max(cursor, cut.top)
    }
    if (cursor < top) emit(cursor, top)
  }
}
