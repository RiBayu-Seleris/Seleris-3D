import { GAIT_NAMES, type GaitClip, type GaitName } from '../clipMeta'

export interface GaitMix {
  idle: number
  readonly weights: Record<GaitName, number>
  phaseRate: number
}

export const STRETCH_DOWN = 0.07
export const STRETCH_UP = 0.25
const MIN_BLEND_BAND = 0.3
const STANDING = 0.03

export function createGaitMix(): GaitMix {
  return { idle: 1, weights: { walk: 0, walkFast: 0, run: 0, sprint: 0 }, phaseRate: 0 }
}

function stride(clip: GaitClip): number {
  return clip.speed * clip.cycle
}

export function mixGait(speed: number, gaits: readonly GaitClip[], out: GaitMix): GaitMix {
  for (const name of GAIT_NAMES) out.weights[name] = 0
  out.idle = 0
  out.phaseRate = 0
  const pace = Number.isFinite(speed) ? Math.max(speed, 0) : 0
  const first = gaits[0]
  if (!first || pace <= STANDING) {
    out.idle = 1
    return out
  }
  const lowest = first.speed * (1 - STRETCH_DOWN)
  if (pace < lowest) {
    const weight = Math.sqrt((pace - STANDING) / (lowest - STANDING))
    out.idle = 1 - weight
    out.weights[first.name] = weight
    out.phaseRate = Math.min(pace / weight, lowest) / stride(first)
    return out
  }
  for (let index = 0; index < gaits.length; index += 1) {
    const clip = gaits[index]
    const next = gaits[index + 1]
    const top = clip.speed * (1 + STRETCH_UP)
    const bottom = next ? next.speed * (1 - STRETCH_DOWN) : Infinity
    const middle = (top + bottom) / 2
    const low = Math.min(top, middle - MIN_BLEND_BAND / 2)
    const high = Math.max(bottom, middle + MIN_BLEND_BAND / 2)
    if (!next || pace <= low) {
      out.weights[clip.name] = 1
      out.phaseRate = pace / stride(clip)
      return out
    }
    if (pace < high) {
      const weight = (pace - low) / (high - low)
      out.weights[clip.name] = 1 - weight
      out.weights[next.name] = weight
      out.phaseRate = pace / (stride(clip) + (stride(next) - stride(clip)) * weight)
      return out
    }
  }
  return out
}
