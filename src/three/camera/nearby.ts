import { GALLERIES } from '../../content/galleries'
import { IS_HQ } from '../../lib/variant'
import { GALLERY_FRAMES, galleryToWorld } from '../architecture/galleries'
import { ATRIUM, GALLERY_SIDES, SIDE_ROLES, polar, sideAngle } from '../architecture/plan'
import { ASSISTANT_HOME, SEATS } from '../hq/layout'
import { HQ } from '../hq/plan'

export interface NearbyTarget {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly reach: number
  readonly level?: number
}

const targets: NearbyTarget[] = []

function wallTarget(id: string, side: number, reach: number): NearbyTarget {
  const [x, , z] = polar(ATRIUM.inradius, sideAngle(side))
  return { id, x, z, reach }
}

if (IS_HQ) {
  targets.push({ id: 'welcome', x: 0, z: HQ.smiWallZ, reach: 8.5, level: 0 })
  targets.push({ id: 'assistant', x: ASSISTANT_HOME.x, z: ASSISTANT_HOME.z, reach: 6.5, level: 0 })
  for (const seat of SEATS) targets.push({ id: seat.id, x: seat.x, z: seat.z, reach: 3, level: 0 })
  for (const level of [0, 1, 2]) targets.push({ id: 'elevator', x: HQ.elevatorX, z: HQ.elevatorZ, reach: 5.2, level })
  for (const frame of GALLERY_FRAMES) {
    const [x, , z] = galleryToWorld(frame, 0, 0, 0.4)
    targets.push({ id: `portal-${frame.id}`, x, z, reach: 5.6, level: frame.level })
  }
} else {
  GALLERIES.forEach((gallery, index) => targets.push(wallTarget(`portal-${gallery.id}`, GALLERY_SIDES[index], 6.4)))
  targets.push(wallTarget('welcome', SIDE_ROLES.indexOf('welcome'), 7))
  targets.push(wallTarget('timeline', SIDE_ROLES.indexOf('timeline'), 7))
  targets.push(wallTarget('map', SIDE_ROLES.indexOf('map'), 7))
}

export function addNearbyTarget(target: NearbyTarget): () => void {
  targets.push(target)
  return () => {
    const index = targets.indexOf(target)
    if (index >= 0) targets.splice(index, 1)
  }
}

export function detectNearby(x: number, z: number, yaw: number, level = 0): string | null {
  const forwardX = Math.sin(yaw)
  const forwardZ = -Math.cos(yaw)
  let best: string | null = null
  let bestDistance = Number.POSITIVE_INFINITY
  for (const target of targets) {
    if ((target.level ?? 0) !== level) continue
    const dx = target.x - x
    const dz = target.z - z
    const distance = Math.hypot(dx, dz)
    if (distance > target.reach || distance < 0.01) continue
    const facing = (dx * forwardX + dz * forwardZ) / distance
    if (facing < 0.35) continue
    if (distance < bestDistance) {
      bestDistance = distance
      best = target.id
    }
  }
  return best
}
