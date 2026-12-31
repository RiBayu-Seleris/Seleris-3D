import { capacityState, type CapacityConfig } from '../../shared/capacity.ts'

export interface Instance {
  id: string
  key: string
  occupancy(now: number): number
}

export class Allocator<T extends Instance> {
  private readonly entries = new Map<string, { instance: T; emptySince?: number }>()

  constructor(private readonly config: CapacityConfig) {}

  get size(): number {
    return this.entries.size
  }

  get(id: string): T | undefined {
    return this.entries.get(id)?.instance
  }

  add(instance: T, now: number): void {
    this.entries.set(instance.id, { instance, emptySince: now })
    this.touch(instance.id, now)
  }

  remove(id: string): void {
    this.entries.delete(id)
  }

  first(key: string): T | undefined {
    for (const { instance } of this.entries.values()) {
      if (instance.key === key) return instance
    }
  }

  leastLoadedOpen(key: string, now: number): T | undefined {
    let selected: T | undefined
    let lowest = Infinity
    for (const { instance } of this.entries.values()) {
      if (instance.key !== key) continue
      const occupancy = instance.occupancy(now)
      if (occupancy < lowest && capacityState(occupancy, this.config) === 'open') {
        selected = instance
        lowest = occupancy
      }
    }
    return selected
  }

  touch(id: string, now: number): void {
    const entry = this.entries.get(id)
    if (!entry) return
    if (entry.instance.occupancy(now) > 0) entry.emptySince = undefined
    else entry.emptySince ??= now
  }

  drain(now: number): T[] {
    const drained: T[] = []
    for (const [id, entry] of this.entries) {
      this.touch(id, now)
      if (entry.emptySince !== undefined && now - entry.emptySince >= this.config.allocation.drainAfterMs) {
        this.entries.delete(id)
        drained.push(entry.instance)
      }
    }
    return drained
  }
}
