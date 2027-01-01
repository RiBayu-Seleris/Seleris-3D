import { Quaternion, Vector3, type Object3D } from 'three'

const CHAIN = [
  ['Bip01_Spine1', 0.25],
  ['Bip01_Spine2', 0.25],
  ['Bip01_Head', 0.5],
] as const

const UP = new Vector3(0, 1, 0)

interface Link {
  readonly bone: Object3D
  readonly share: number
  readonly rest: Quaternion
}

export class UpperBodyTwist {
  private readonly links: Link[]
  private readonly parentWorld = new Quaternion()
  private readonly axis = new Vector3()
  private readonly spin = new Quaternion()

  constructor(model: Object3D) {
    this.links = CHAIN.flatMap(([name, share]) => {
      const bone = model.getObjectByName(name)
      return bone ? [{ bone, share, rest: bone.quaternion.clone() }] : []
    })
  }

  get linked(): number {
    return this.links.length
  }

  reset(): void {
    for (const link of this.links) link.bone.quaternion.copy(link.rest)
  }

  apply(yaw: number): void {
    if (Math.abs(yaw) < 1e-4) return
    for (const link of this.links) {
      const parent = link.bone.parent
      if (!parent) continue
      parent.getWorldQuaternion(this.parentWorld)
      this.axis.copy(UP).applyQuaternion(this.parentWorld.invert())
      this.spin.setFromAxisAngle(this.axis, -yaw * link.share)
      link.bone.quaternion.premultiply(this.spin)
    }
  }
}
