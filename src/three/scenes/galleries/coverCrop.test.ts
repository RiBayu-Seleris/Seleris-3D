import { Texture } from 'three'
import { describe, expect, it } from 'vitest'
import { coverCrop } from './coverCrop'

describe('coverCrop (V1-07)', () => {
  it('leaves the shared cached texture untouched', () => {
    const shared = new Texture()
    const wide = coverCrop(shared, 2, 1)
    const tall = coverCrop(shared, 0.5, 1)
    expect(shared.repeat.toArray()).toEqual([1, 1])
    expect(shared.offset.toArray()).toEqual([0, 0])
    expect(wide.repeat.toArray()).toEqual([0.5, 1])
    expect(wide.offset.toArray()).toEqual([0.25, 0])
    expect(tall.repeat.toArray()).toEqual([1, 0.5])
    expect(tall.offset.toArray()).toEqual([0, 0.25])
    expect(wide.source).toBe(shared.source)
  })
})
