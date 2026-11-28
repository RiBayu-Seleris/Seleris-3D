import { lerp, shortestAngle, type Vec3 } from '../../lib/math'
import { IS_HQ } from '../../lib/variant'
import { GALLERY_FRAMES, frameOf, galleryAt, galleryToWorld, type GalleryFrame } from '../architecture/galleries'
import { PATH_OBSTACLES } from '../architecture/galleryLayout'
import { ATRIUM, HALL, angleOf, polar } from '../architecture/plan'
import { ELEVATOR, HQ_PATH_OBSTACLES, hqZone } from '../hq/layout'
import { HQ, levelBase, levelOf } from '../hq/plan'
import { HQ_ATRIUM_GATE, elevatorLanding } from '../hq/stations'
import type { RouteAnchor, SceneCameraConfig } from './SceneCameraConfig'
import { ENTRANCE_ANCHORS } from './stations'

export interface PathAnchor {
  readonly position: Vec3
  readonly yaw: number
  readonly pitch: number
  readonly fov: number
}

export type PathZone = 'atrium' | 'hall' | 'exterior' | 'gallery'

interface Place {
  readonly zone: PathZone
  readonly frame: GalleryFrame | null
  readonly level: number
}

interface Obstacle {
  readonly x: number
  readonly z: number
  readonly radius: number
  readonly level: number | null
}

const OBSTACLE_MARGIN = 0.45
const OBSTACLES: readonly Obstacle[] = [
  ...(IS_HQ
    ? HQ_PATH_OBSTACLES.map((obstacle) => ({
        x: obstacle.x,
        z: obstacle.z,
        radius: obstacle.radius + OBSTACLE_MARGIN,
        level: obstacle.level ?? null,
      }))
    : []),
  ...GALLERY_FRAMES.flatMap((frame) =>
    PATH_OBSTACLES[frame.id].map((obstacle) => {
      const [x, , z] = galleryToWorld(frame, obstacle.x, 0, obstacle.z)
      return { x, z, radius: obstacle.radius + OBSTACLE_MARGIN, level: frame.level }
    }),
  ),
]

const ATRIUM_GATE: RouteAnchor = IS_HQ ? HQ_ATRIUM_GATE : { position: [0, 1.95, 12.8], target: [0, 4.8, -2], fov: 57 }
const LOBBY_ARC_MAX = 12.2
const EYE = 1.75
const ROOM_FOV = 58

export function orientationTowards(position: Vec3, target: Vec3): { yaw: number; pitch: number } {
  const dx = target[0] - position[0]
  const dy = target[1] - position[1]
  const dz = target[2] - position[2]
  return { yaw: Math.atan2(dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }
}

export function anchorFromRoute(anchor: RouteAnchor): PathAnchor {
  return { position: anchor.position, fov: anchor.fov, ...orientationTowards(anchor.position, anchor.target) }
}

function isPortrait(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < window.innerHeight
}

export function anchorFromStation(station: SceneCameraConfig): PathAnchor {
  const view = station.portrait && isPortrait() ? { ...station, ...station.portrait } : station
  return { position: view.position, fov: view.fov, ...orientationTowards(view.position, view.target) }
}

function placeOf(position: Vec3): Place {
  const [x, y, z] = position
  const frame = galleryAt(x, z, y)
  if (frame) return { zone: 'gallery', frame, level: frame.level }
  if (IS_HQ) {
    const zone = hqZone(x, z)
    if (zone === 'exterior') return { zone, frame: null, level: 0 }
    const level = levelOf(y)
    if (level > 0) return { zone: 'atrium', frame: null, level }
    return { zone, frame: null, level: 0 }
  }
  if (Math.hypot(x, z) < ATRIUM.inradius - 0.2) return { zone: 'atrium', frame: null, level: 0 }
  if (Math.abs(x) <= HALL.halfWidth && z >= ATRIUM.inradius - 0.2 && z <= HALL.end + 4.5) return { zone: 'hall', frame: null, level: 0 }
  return { zone: 'exterior', frame: null, level: 0 }
}

function placeOfStation(station: SceneCameraConfig): Place {
  if (station.zone === 'gallery' && station.galleryId) {
    const frame = frameOf(station.galleryId)
    return { zone: 'gallery', frame, level: frame.level }
  }
  if (station.zone === 'exterior') return { zone: 'exterior', frame: null, level: 0 }
  return { zone: 'atrium', frame: null, level: IS_HQ ? levelOf(station.position[1]) : 0 }
}

export function zoneOf(position: Vec3): PathZone {
  return placeOf(position).zone
}

function route(position: Vec3, target: Vec3, fov: number): PathAnchor {
  return { position, fov, ...orientationTowards(position, target) }
}

function enterGallery(frame: GalleryFrame): PathAnchor[] {
  if (IS_HQ) {
    return [
      route(galleryToWorld(frame, 0, EYE, 1.6), galleryToWorld(frame, 0, 2.3, -8), ROOM_FOV),
      route(galleryToWorld(frame, 0, EYE, -1.4), galleryToWorld(frame, 0, 2.4, -14), ROOM_FOV),
    ]
  }
  const angle = frame.angle
  return [
    route(polar(9.8, angle, 1.75), polar(16, angle, 2.7), 56),
    route(polar(15.1, angle, 1.75), polar(24, angle, 2.5), ROOM_FOV),
    route(polar(18.6, angle, 1.75), polar(30, angle, 2.4), ROOM_FOV),
  ]
}

function exitGallery(frame: GalleryFrame): PathAnchor[] {
  if (IS_HQ) {
    return [
      route(galleryToWorld(frame, 0, EYE, -1.6), galleryToWorld(frame, 0, 2.1, 6), ROOM_FOV),
      route(galleryToWorld(frame, 0, EYE, 1.6), [0, frame.floorY + 2.6, 0], 60),
    ]
  }
  const angle = frame.angle
  return [
    route(polar(18.6, angle, 1.75), polar(11, angle, 2.3), ROOM_FOV),
    route(polar(15.1, angle, 1.75), polar(6, angle, 2.6), ROOM_FOV),
    route(polar(10.2, angle, 1.75), polar(0, angle, 3.6), 56),
  ]
}

type RadiusRule = (t: number, r0: number, r1: number) => number

function lobbyRadius(t: number, r0: number, r1: number): number {
  return Math.min(Math.max(lerp(r0, r1, t), ATRIUM.safeOrbit), IS_HQ ? LOBBY_ARC_MAX : Number.POSITIVE_INFINITY)
}

function arc(from: PathAnchor, to: PathAnchor, radiusOf: RadiusRule = lobbyRadius, lift = 0.22): PathAnchor[] {
  const r0 = Math.hypot(from.position[0], from.position[2])
  const r1 = Math.hypot(to.position[0], to.position[2])
  if (r0 < 1 || r1 < 1) return []
  const a0 = angleOf(from.position[0], from.position[2])
  const a1 = angleOf(to.position[0], to.position[2])
  const delta = shortestAngle(a0, a1)
  const steps = Math.ceil(Math.abs(delta) / 0.4)
  const yawDelta = shortestAngle(from.yaw, to.yaw)
  const anchors: PathAnchor[] = []
  for (let index = 1; index < steps; index += 1) {
    const t = index / steps
    const y = lerp(from.position[1], to.position[1], t) + lift * Math.sin(Math.PI * t)
    anchors.push({
      position: polar(radiusOf(t, r0, r1), a0 + delta * t, y),
      yaw: from.yaw + yawDelta * t,
      pitch: lerp(from.pitch, to.pitch, t),
      fov: lerp(from.fov, to.fov, t),
    })
  }
  return anchors
}

function entering(from: PathAnchor): PathAnchor[] {
  return ENTRANCE_ANCHORS.filter((anchor) => anchor.position[2] < from.position[2] - 1.5).map(anchorFromRoute)
}

function leaving(from: PathAnchor): PathAnchor[] {
  return [...ENTRANCE_ANCHORS]
    .reverse()
    .filter((anchor) => anchor.position[2] > from.position[2] + 1.5)
    .map(anchorFromRoute)
}

function intoAtrium(from: PathAnchor, place: Place): PathAnchor[] {
  if (place.zone === 'gallery' && place.frame) return exitGallery(place.frame)
  if (place.zone === 'hall' || place.zone === 'exterior') return [...entering(from), anchorFromRoute(ATRIUM_GATE)]
  return []
}

function outOfAtrium(place: Place): PathAnchor[] {
  if (place.zone === 'gallery' && place.frame) return enterGallery(place.frame)
  if (place.zone === 'exterior' || place.zone === 'hall') {
    const gate = anchorFromRoute(ATRIUM_GATE)
    return [gate, ...leaving(gate)]
  }
  return []
}

export type PathSegment =
  | { readonly kind: 'move'; readonly anchors: PathAnchor[] }
  | { readonly kind: 'turn' | 'ride'; readonly from: PathAnchor; readonly to: PathAnchor; readonly duration: number }
  | { readonly kind: 'pause'; readonly duration: number; readonly doorsOpen: boolean }

const CABIN_EYE = 1.7

function cabinPoint(level: number): Vec3 {
  return [ELEVATOR.x, levelBase(level) + CABIN_EYE, ELEVATOR.z]
}

function atriumPoint(level: number): Vec3 {
  return [0, levelBase(level) + 3.4, 0]
}

function travelOnLevel(current: PathAnchor, next: PathAnchor, level: number): PathAnchor[] {
  if (level === 0) return arc(current, next)
  return arc(current, next, () => HQ.balconyRadius, 0)
}

function sameLevelPath(from: PathAnchor, origin: Place, target: Place, destination: PathAnchor): PathAnchor[] {
  if (origin.zone === 'gallery' && target.zone === 'gallery' && origin.frame === target.frame) {
    return avoidObstacles(unwrap([from, destination]))
  }
  if (origin.zone === 'exterior' && target.zone === 'exterior') return unwrap([from, destination])
  if (origin.zone === 'hall' && target.zone === 'exterior') return unwrap([from, ...leaving(from), destination])
  const anchors: PathAnchor[] = [from, ...intoAtrium(from, origin)]
  const approach = outOfAtrium(target)
  anchors.push(...travelOnLevel(anchors.at(-1) ?? from, approach[0] ?? destination, origin.level), ...approach, destination)
  return avoidObstacles(unwrap(anchors))
}

function buildHQPlan(from: PathAnchor, station: SceneCameraConfig): PathSegment[] {
  const destination = anchorFromStation(station)
  const origin = placeOf(from.position)
  const target = placeOfStation(station)
  if (origin.level === target.level) return [{ kind: 'move', anchors: sameLevelPath(from, origin, target, destination) }]

  const start = origin.level
  const end = target.level
  const back: Vec3 = [ELEVATOR.x * 1.5, levelBase(start) + CABIN_EYE, ELEVATOR.z * 1.5]
  const approachCabin = route(elevatorLanding(3.1, start, EYE), cabinPoint(start), 60)
  const walkIn: PathAnchor[] = [from, ...intoAtrium(from, origin)]
  walkIn.push(
    ...travelOnLevel(walkIn.at(-1) ?? from, approachCabin, start),
    approachCabin,
    route(elevatorLanding(1.2, start, EYE), back, 62),
    route(cabinPoint(start), back, 64),
  )
  const walkInPath = avoidObstacles(unwrap(walkIn))
  const inside = walkInPath[walkInPath.length - 1]
  const outward = route(cabinPoint(start), atriumPoint(start), 64)
  const facingOut: PathAnchor = { ...outward, yaw: inside.yaw + shortestAngle(inside.yaw, outward.yaw) }
  const arrived: PathAnchor = { ...route(cabinPoint(end), atriumPoint(end), 64), yaw: facingOut.yaw }
  const approach = outOfAtrium(target)
  const stepOut = route(elevatorLanding(3.1, end, EYE), atriumPoint(end), 62)
  const walkOut: PathAnchor[] = [arrived, stepOut]
  walkOut.push(...travelOnLevel(stepOut, approach[0] ?? destination, end), ...approach, destination)
  const climb = Math.abs(levelBase(end) - levelBase(start))
  return [
    { kind: 'move', anchors: walkInPath },
    { kind: 'turn', from: inside, to: facingOut, duration: 1.8 },
    { kind: 'pause', duration: 0.9, doorsOpen: false },
    { kind: 'ride', from: facingOut, to: arrived, duration: 3.4 + climb * 0.42 },
    { kind: 'pause', duration: 1, doorsOpen: true },
    { kind: 'move', anchors: avoidObstacles(unwrap(walkOut)) },
  ]
}

export function buildPlan(from: PathAnchor, station: SceneCameraConfig): PathSegment[] {
  if (IS_HQ) return buildHQPlan(from, station)
  return [{ kind: 'move', anchors: buildPath(from, station) }]
}

export function buildPath(from: PathAnchor, station: SceneCameraConfig): PathAnchor[] {
  const destination = anchorFromStation(station)
  const origin = placeOf(from.position)
  const target = placeOfStation(station)

  if (origin.zone === 'gallery' && target.zone === 'gallery' && origin.frame === target.frame) {
    return avoidObstacles(unwrap([from, destination]))
  }
  if (origin.zone === 'exterior' && target.zone === 'exterior') return unwrap([from, destination])
  if (origin.zone === 'hall' && target.zone === 'exterior') return unwrap([from, ...leaving(from), destination])

  const inbound = intoAtrium(from, origin)
  const outbound = outOfAtrium(target)
  const atriumStart = inbound.at(-1) ?? from
  const atriumEnd = outbound[0] ?? destination
  const bridge = arc(atriumStart, atriumEnd)
  return avoidObstacles(unwrap([from, ...inbound, ...bridge, ...outbound, destination]))
}

function detour(a: PathAnchor, b: PathAnchor): PathAnchor | null {
  const ax = a.position[0]
  const az = a.position[2]
  const dx = b.position[0] - ax
  const dz = b.position[2] - az
  const lengthSquared = dx * dx + dz * dz
  if (lengthSquared < 0.0001) return null
  const level = IS_HQ ? levelOf(a.position[1]) : 0
  if (IS_HQ && levelOf(b.position[1]) !== level) return null
  for (const obstacle of OBSTACLES) {
    if (obstacle.level !== null && obstacle.level !== level) continue
    const t = Math.min(Math.max(((obstacle.x - ax) * dx + (obstacle.z - az) * dz) / lengthSquared, 0), 1)
    const px = ax + dx * t
    const pz = az + dz * t
    const offsetX = px - obstacle.x
    const offsetZ = pz - obstacle.z
    const distance = Math.hypot(offsetX, offsetZ)
    if (distance >= obstacle.radius || t <= 0.02 || t >= 0.98) continue
    const length = Math.sqrt(lengthSquared)
    const normalX = distance > 0.01 ? offsetX / distance : -dz / length
    const normalZ = distance > 0.01 ? offsetZ / distance : dx / length
    return {
      position: [obstacle.x + normalX * obstacle.radius, lerp(a.position[1], b.position[1], t), obstacle.z + normalZ * obstacle.radius],
      yaw: lerp(a.yaw, b.yaw, t),
      pitch: lerp(a.pitch, b.pitch, t),
      fov: lerp(a.fov, b.fov, t),
    }
  }
  return null
}

function avoidObstacles(anchors: PathAnchor[]): PathAnchor[] {
  const result = [...anchors]
  for (let pass = 0; pass < 3; pass += 1) {
    let changed = false
    for (let index = 0; index < result.length - 1; index += 1) {
      const waypoint = detour(result[index], result[index + 1])
      if (!waypoint) continue
      result.splice(index + 1, 0, waypoint)
      changed = true
      index += 1
    }
    if (!changed) break
  }
  return result
}

function unwrap(anchors: PathAnchor[]): PathAnchor[] {
  const result: PathAnchor[] = []
  for (const anchor of anchors) {
    const previous = result.at(-1)
    if (!previous) {
      result.push(anchor)
      continue
    }
    const distance = Math.hypot(
      anchor.position[0] - previous.position[0],
      anchor.position[1] - previous.position[1],
      anchor.position[2] - previous.position[2],
    )
    const adjusted = { ...anchor, yaw: previous.yaw + shortestAngle(previous.yaw, anchor.yaw) }
    if (distance < 0.35 && result.length > 1) {
      if (anchor === anchors[anchors.length - 1]) result[result.length - 1] = adjusted
      continue
    }
    result.push(adjusted)
  }
  return result
}
