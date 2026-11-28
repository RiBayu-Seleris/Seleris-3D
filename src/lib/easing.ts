export type Keyframe = readonly [time: number, value: number]

export function keyframeEase(keyframes: readonly Keyframe[]): (progress: number) => number {
  const count = keyframes.length
  const slopes: number[] = new Array(count).fill(0)
  const secants: number[] = []
  for (let index = 0; index < count - 1; index += 1) {
    const [t0, v0] = keyframes[index]
    const [t1, v1] = keyframes[index + 1]
    secants.push((v1 - v0) / (t1 - t0))
  }
  for (let index = 1; index < count - 1; index += 1) {
    const left = secants[index - 1]
    const right = secants[index]
    slopes[index] = left * right <= 0 ? 0 : (2 * left * right) / (left + right)
  }
  return (progress: number) => {
    if (progress <= 0) return 0
    if (progress >= 1) return 1
    let index = 0
    while (index < count - 2 && progress > keyframes[index + 1][0]) index += 1
    const [t0, v0] = keyframes[index]
    const [t1, v1] = keyframes[index + 1]
    const span = t1 - t0
    const s = (progress - t0) / span
    const s2 = s * s
    const s3 = s2 * s
    return (
      (2 * s3 - 3 * s2 + 1) * v0 +
      (s3 - 2 * s2 + s) * span * slopes[index] +
      (-2 * s3 + 3 * s2) * v1 +
      (s3 - s2) * span * slopes[index + 1]
    )
  }
}
