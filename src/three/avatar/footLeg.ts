import { Vector3, type Object3D } from 'three'
import type { LegChain } from './legReach'

export type Contact = 'heel' | 'toe'

export interface Leg extends LegChain {
  readonly toe: Object3D
  readonly heelRest: number
  readonly toeRest: number
  readonly lock: Vector3
  readonly offset: Vector3
  readonly stepFrom: Vector3
  readonly lastHeel: Vector3
  readonly lastToe: Vector3
  contact: Contact | null
  stepTime: number
  tracked: boolean
}

export interface Grip {
  plants: boolean
  holds: boolean
}

export const NOT_STEPPING = -1

export function createLeg(model: Object3D, side: 'L' | 'R', base: number): Leg[] {
  const thigh = model.getObjectByName(`Bip01_${side}_Thigh`)
  const calf = model.getObjectByName(`Bip01_${side}_Calf`)
  const foot = model.getObjectByName(`Bip01_${side}_Foot`)
  const toe = model.getObjectByName(`Bip01_${side}_Toe0`)
  if (!thigh || !calf || !foot || !toe) return []
  return [
    {
      thigh,
      calf,
      foot,
      toe,
      heelRest: foot.getWorldPosition(new Vector3()).y - base,
      toeRest: toe.getWorldPosition(new Vector3()).y - base,
      lock: new Vector3(),
      offset: new Vector3(),
      stepFrom: new Vector3(),
      lastHeel: new Vector3(),
      lastToe: new Vector3(),
      contact: null,
      stepTime: NOT_STEPPING,
      tracked: false,
    },
  ]
}
