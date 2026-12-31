import { shortestAngle } from '../lib/math'

export interface PeerSample {
  readonly at: number
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
}

export interface PeerPose {
  x: number
  y: number
  z: number
  yaw: number
  speed: number
}

export const INTERPOLATION_DELAY_MS = 120
const MAX_SAMPLES = 32
const MAX_EXTRAPOLATION_MS = 250

export class SnapshotBuffer {
  private readonly samples: PeerSample[] = []

  push(sample: PeerSample): void {
    const last = this.samples[this.samples.length - 1]
    if (last && sample.at <= last.at) return
    this.samples.push(sample)
    if (this.samples.length > MAX_SAMPLES) this.samples.shift()
  }

  get size(): number {
    return this.samples.length
  }

  sample(now: number, out: PeerPose, delayMs = INTERPOLATION_DELAY_MS): boolean {
    const samples = this.samples
    if (samples.length === 0) return false
    const renderAt = now - delayMs
    while (samples.length > 2 && samples[1].at <= renderAt) samples.shift()
    const first = samples[0]
    if (samples.length === 1 || renderAt <= first.at) {
      write(out, first, 0)
      return true
    }
    const second = samples[1]
    const span = Math.max(second.at - first.at, 1)
    const travel = Math.hypot(second.x - first.x, second.z - first.z)
    const speed = (travel / span) * 1000
    if (renderAt >= second.at) {
      const ahead = Math.min(renderAt - second.at, MAX_EXTRAPOLATION_MS) / span
      out.x = second.x + (second.x - first.x) * ahead
      out.y = second.y
      out.z = second.z + (second.z - first.z) * ahead
      out.yaw = second.yaw
      out.speed = renderAt - second.at > MAX_EXTRAPOLATION_MS ? 0 : speed
      return true
    }
    const t = (renderAt - first.at) / span
    out.x = first.x + (second.x - first.x) * t
    out.y = first.y + (second.y - first.y) * t
    out.z = first.z + (second.z - first.z) * t
    out.yaw = first.yaw + shortestAngle(first.yaw, second.yaw) * t
    out.speed = speed
    return true
  }
}

function write(out: PeerPose, sample: PeerSample, speed: number): void {
  out.x = sample.x
  out.y = sample.y
  out.z = sample.z
  out.yaw = sample.yaw
  out.speed = speed
}
