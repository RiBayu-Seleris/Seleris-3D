interface Point {
  x: number
  z: number
}

export class SpatialGrid {
  private readonly cells = new Map<string, Map<string, Point>>()
  private readonly occupied = new Map<string, string>()

  constructor(private readonly cellSize: number) {}

  set(id: string, point: Point): void {
    const key = this.key(point.x, point.z)
    if (this.occupied.get(id) !== key) this.delete(id)
    let cell = this.cells.get(key)
    if (!cell) this.cells.set(key, cell = new Map())
    cell.set(id, point)
    this.occupied.set(id, key)
  }

  delete(id: string): void {
    const key = this.occupied.get(id)
    if (key === undefined) return
    const cell = this.cells.get(key)
    cell?.delete(id)
    if (cell?.size === 0) this.cells.delete(key)
    this.occupied.delete(id)
  }

  nearest(originId: string, origin: Point, radius: number, limit: number): string[] {
    const minX = Math.floor((origin.x - radius) / this.cellSize)
    const maxX = Math.floor((origin.x + radius) / this.cellSize)
    const minZ = Math.floor((origin.z - radius) / this.cellSize)
    const maxZ = Math.floor((origin.z + radius) / this.cellSize)
    const candidates: { id: string; distance: number }[] = []
    const include = (cell: Map<string, Point> | undefined) => {
      for (const [id, point] of cell ?? []) {
        if (id === originId) continue
        const distance = Math.hypot(origin.x - point.x, origin.z - point.z)
        if (distance <= radius) candidates.push({ id, distance })
      }
    }

    const scanSize = (maxX - minX + 1) * (maxZ - minZ + 1)
    if (scanSize > this.cells.size || ![minX, maxX, minZ, maxZ].every(Number.isSafeInteger)) {
      for (const cell of this.cells.values()) include(cell)
    } else {
      for (let x = minX; x <= maxX; x++) {
        for (let z = minZ; z <= maxZ; z++) include(this.cells.get(`${x}:${z}`))
      }
    }

    return candidates.sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id)).slice(0, limit).map(({ id }) => id)
  }

  private key(x: number, z: number): string {
    return `${Math.floor(x / this.cellSize)}:${Math.floor(z / this.cellSize)}`
  }
}
