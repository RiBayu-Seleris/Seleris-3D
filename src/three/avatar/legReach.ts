import { MathUtils, Quaternion, Vector3, type Object3D } from 'three'

export interface LegChain {
  readonly thigh: Object3D
  readonly calf: Object3D
  readonly foot: Object3D
}

const hip = new Vector3()
const knee = new Vector3()
const ankle = new Vector3()
const toHip = new Vector3()
const toAnkle = new Vector3()
const bend = new Vector3()
const from = new Vector3()
const to = new Vector3()
const rotation = new Quaternion()
const local = new Quaternion()
const parentWorld = new Quaternion()
const footWorld = new Quaternion()

function rotateInWorld(bone: Object3D, turn: Quaternion): void {
  const parent = bone.parent
  if (!parent) return
  parent.getWorldQuaternion(parentWorld)
  local.copy(parentWorld).invert().multiply(turn).multiply(parentWorld)
  bone.quaternion.premultiply(local)
  bone.updateMatrixWorld(true)
}

export function reachAnkle(leg: LegChain, target: Vector3, sideAxis: Vector3): void {
  leg.thigh.getWorldPosition(hip)
  leg.calf.getWorldPosition(knee)
  leg.foot.getWorldPosition(ankle)
  leg.foot.getWorldQuaternion(footWorld)
  const upper = hip.distanceTo(knee)
  const lower = knee.distanceTo(ankle)
  const span = MathUtils.clamp(hip.distanceTo(target), Math.abs(upper - lower) + 1e-3, upper + lower - 1e-3)
  toHip.subVectors(hip, knee)
  toAnkle.subVectors(ankle, knee)
  const current = toHip.angleTo(toAnkle)
  const desired = Math.acos(MathUtils.clamp((upper * upper + lower * lower - span * span) / (2 * upper * lower), -1, 1))
  bend.crossVectors(toHip, toAnkle)
  if (bend.lengthSq() < 1e-10) bend.copy(sideAxis)
  rotateInWorld(leg.calf, rotation.setFromAxisAngle(bend.normalize(), desired - current))
  leg.foot.getWorldPosition(ankle)
  from.subVectors(ankle, hip).normalize()
  to.subVectors(target, hip).normalize()
  rotateInWorld(leg.thigh, rotation.setFromUnitVectors(from, to))
  const footParent = leg.foot.parent
  if (!footParent) return
  footParent.getWorldQuaternion(parentWorld)
  leg.foot.quaternion.copy(parentWorld.invert().multiply(footWorld))
  leg.foot.updateMatrixWorld(true)
}
