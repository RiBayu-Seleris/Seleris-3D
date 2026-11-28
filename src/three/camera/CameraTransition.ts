import { CatmullRomCurve3, Vector3 } from 'three'
import { clamp } from '../../lib/math'
import type { PathAnchor } from './CameraPath'

export interface CameraPose {
  readonly position: Vector3
  yaw: number
  pitch: number
  fov: number
}

const TURN_RATE = 0.9

export class CameraTransition {
  readonly duration: number
  private readonly path: CatmullRomCurve3
  private readonly orientation: CatmullRomCurve3
  private readonly measurable: boolean
  private readonly length: number
  private readonly scratch = new Vector3()

  constructor(anchors: readonly PathAnchor[], speed: number, minDuration: number, maxDuration: number) {
    const safe = anchors.length >= 2 ? anchors : [anchors[0], anchors[0]]
    this.path = new CatmullRomCurve3(
      safe.map((anchor) => new Vector3(...anchor.position)),
      false,
      'centripetal',
    )
    this.orientation = new CatmullRomCurve3(
      safe.map((anchor) => new Vector3(anchor.yaw, anchor.pitch, anchor.fov)),
      false,
      'catmullrom',
      0.5,
    )
    const length = this.path.getLength()
    this.length = length
    this.measurable = length > 0.05
    const turn = Math.abs(safe[safe.length - 1].yaw - safe[0].yaw)
    const travelTime = length / Math.max(speed, 0.1)
    this.duration = clamp(Math.max(travelTime, turn / TURN_RATE), minDuration, maxDuration)
  }

  sample(progress: number, pose: CameraPose): void {
    const u = clamp(progress, 0, 1)
    let t = u
    if (this.measurable) {
      this.path.getPointAt(u, pose.position)
      t = this.path.getUtoTmapping(u, u * this.length)
    } else {
      this.path.getPoint(u, pose.position)
    }
    this.orientation.getPoint(t, this.scratch)
    pose.yaw = this.scratch.x
    pose.pitch = this.scratch.y
    pose.fov = this.scratch.z
  }
}
