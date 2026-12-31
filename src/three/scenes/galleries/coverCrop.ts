import type { Texture } from 'three'

export function coverCrop(source: Texture, imageAspect: number, frameAspect: number): Texture {
  const cropped = source.clone()
  if (imageAspect > frameAspect) {
    cropped.repeat.set(frameAspect / imageAspect, 1)
    cropped.offset.set((1 - frameAspect / imageAspect) / 2, 0)
  } else {
    cropped.repeat.set(1, imageAspect / frameAspect)
    cropped.offset.set(0, (1 - imageAspect / frameAspect) / 2)
  }
  return cropped
}
