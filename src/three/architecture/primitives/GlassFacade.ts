import type { MaterialKey } from '../../materials/presets'
import type { GeometryBatch } from '../batch'
import { glassPanel } from './GlassPanel'

export interface GlassFacadeSpec {
  readonly angle: number
  readonly radius: number
  readonly along?: number
  readonly bottom: number
  readonly width: number
  readonly height: number
  readonly columns: number
  readonly rows: number
  readonly frame: MaterialKey
  readonly mullion: number
  readonly depth: number
  readonly outerGlass?: MaterialKey
  readonly innerGlass?: MaterialKey
  readonly skipCells?: readonly [column: number, row: number][]
}

export function glassFacade(batch: GeometryBatch, spec: GlassFacadeSpec): void {
  const along = spec.along ?? 0
  const cellWidth = spec.width / spec.columns
  const cellHeight = spec.height / spec.rows
  const skipped = new Set((spec.skipCells ?? []).map(([column, row]) => `${column}:${row}`))
  for (let column = 0; column < spec.columns; column += 1) {
    for (let row = 0; row < spec.rows; row += 1) {
      if (skipped.has(`${column}:${row}`)) continue
      const cellAlong = along - spec.width / 2 + cellWidth * (column + 0.5)
      const cellBottom = spec.bottom + cellHeight * row
      if (spec.outerGlass) {
        glassPanel(batch, {
          material: spec.outerGlass,
          angle: spec.angle,
          radius: spec.radius + 0.015,
          along: cellAlong,
          bottom: cellBottom,
          width: cellWidth,
          height: cellHeight,
          facing: 'outward',
        })
      }
      if (spec.innerGlass) {
        glassPanel(batch, {
          material: spec.innerGlass,
          angle: spec.angle,
          radius: spec.radius - 0.015,
          along: cellAlong,
          bottom: cellBottom,
          width: cellWidth,
          height: cellHeight,
          facing: 'inward',
        })
      }
    }
  }
  for (let column = 0; column <= spec.columns; column += 1) {
    batch.sideBox(spec.frame, spec.angle, spec.radius, along - spec.width / 2 + cellWidth * column, spec.bottom, [
      spec.mullion,
      spec.height,
      spec.depth,
    ])
  }
  for (let row = 0; row <= spec.rows; row += 1) {
    batch.sideBox(spec.frame, spec.angle, spec.radius, along, spec.bottom + cellHeight * row - spec.mullion / 2, [
      spec.width + spec.mullion,
      spec.mullion,
      spec.depth,
    ])
  }
}
