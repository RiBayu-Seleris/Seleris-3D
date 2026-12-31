export interface WalkGridLevel {
  readonly level: number
  readonly floorY: number
  readonly originX: number
  readonly originZ: number
  readonly columns: number
  readonly rows: number
  readonly cells: string
}

export interface WalkGrid {
  readonly schemaVersion: 1
  readonly cellSize: number
  readonly levels: readonly WalkGridLevel[]
}

export interface DecodedWalkLevel extends Omit<WalkGridLevel, 'cells'> {
  readonly bits: Uint8Array
}

export interface DecodedWalkGrid {
  readonly cellSize: number
  readonly levels: ReadonlyMap<number, DecodedWalkLevel>
}

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

export function encodeBits(bits: Uint8Array): string {
  let out = ''
  for (let index = 0; index < bits.length; index += 3) {
    const a = bits[index]
    const b = bits[index + 1] ?? 0
    const c = bits[index + 2] ?? 0
    const chunk = (a << 16) | (b << 8) | c
    out += BASE64[(chunk >> 18) & 63] + BASE64[(chunk >> 12) & 63]
    out += index + 1 < bits.length ? BASE64[(chunk >> 6) & 63] : '='
    out += index + 2 < bits.length ? BASE64[chunk & 63] : '='
  }
  return out
}

export function decodeBits(text: string, byteLength: number): Uint8Array {
  const bits = new Uint8Array(byteLength)
  let cursor = 0
  for (let index = 0; index < text.length && cursor < byteLength; index += 4) {
    const values = [0, 1, 2, 3].map((offset) => Math.max(0, BASE64.indexOf(text[index + offset] ?? 'A')))
    const chunk = (values[0] << 18) | (values[1] << 12) | (values[2] << 6) | values[3]
    for (const shift of [16, 8, 0]) if (cursor < byteLength) bits[cursor++] = (chunk >> shift) & 255
  }
  return bits
}

export function decodeWalkGrid(grid: WalkGrid): DecodedWalkGrid {
  if (grid.schemaVersion !== 1 || !(grid.cellSize > 0)) throw new Error('unsupported walk grid')
  const levels = new Map<number, DecodedWalkLevel>()
  for (const level of grid.levels) {
    const byteLength = Math.ceil((level.columns * level.rows) / 8)
    const { cells, ...rest } = level
    levels.set(level.level, { ...rest, bits: decodeBits(cells, byteLength) })
  }
  return { cellSize: grid.cellSize, levels }
}

export function walkableOnGrid(grid: DecodedWalkGrid, x: number, z: number, level: number): boolean {
  const layer = grid.levels.get(level)
  if (!layer) return false
  const column = Math.floor((x - layer.originX) / grid.cellSize)
  const row = Math.floor((z - layer.originZ) / grid.cellSize)
  if (column < 0 || row < 0 || column >= layer.columns || row >= layer.rows) return false
  const index = row * layer.columns + column
  return (layer.bits[index >> 3] & (1 << (index & 7))) !== 0
}

export function constrainOnGrid(
  grid: DecodedWalkGrid,
  level: number,
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
): readonly [number, number] {
  if (walkableOnGrid(grid, toX, toZ, level) || !walkableOnGrid(grid, fromX, fromZ, level)) return [toX, toZ]
  if (walkableOnGrid(grid, toX, fromZ, level)) return [toX, fromZ]
  if (walkableOnGrid(grid, fromX, toZ, level)) return [fromX, toZ]
  return [fromX, fromZ]
}
