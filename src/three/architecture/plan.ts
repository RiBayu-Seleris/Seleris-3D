import { degrees, type Vec3 } from '../../lib/math'

export const SIDES = 12
export const SIDE_ANGLE = (Math.PI * 2) / SIDES
export const HALF_SIDE_ANGLE = SIDE_ANGLE / 2

export function sideAngle(side: number): number {
  return side * SIDE_ANGLE
}

export function polar(radius: number, angle: number, y = 0): Vec3 {
  return [Math.sin(angle) * radius, y, -Math.cos(angle) * radius]
}

export function angleOf(x: number, z: number): number {
  return Math.atan2(x, -z)
}

export function circumradius(inradius: number): number {
  return inradius / Math.cos(HALF_SIDE_ANGLE)
}

export function sideLength(inradius: number): number {
  return 2 * inradius * Math.tan(HALF_SIDE_ANGLE)
}

export function inwardRotation(angle: number): number {
  return -angle
}

export function outwardRotation(angle: number): number {
  return Math.PI - angle
}

export const EYE_HEIGHT = 1.7

export const ATRIUM = {
  inradius: 15,
  outerInradius: 15.6,
  wallThickness: 0.6,
  wallTop: 9,
  beamTop: 10.2,
  clerestoryTop: 15,
  crownTop: 16,
  domeTop: 21,
  oculusInradius: 2.6,
  portalWidth: 4.8,
  portalHeight: 6.2,
  entranceWidth: 7,
  entranceHeight: 7.2,
  safeOrbit: 7.4,
} as const

export const RING = {
  outerInradius: 34,
  wallThickness: 0.5,
  facadeTop: 8.2,
  roofBottom: 8.6,
  roofTop: 9.4,
  roofOverhang: 1.4,
  slitWidth: 0.7,
  slitBottom: 1.2,
  slitTop: 7,
  slitOffsets: [-5.6, 0, 5.6],
} as const

export const HALL = {
  halfWidth: 4.5,
  wallThickness: 0.4,
  ceiling: 7.2,
  start: 15.6,
  end: 34,
} as const

export const PORTAL = {
  innerHalfWidth: 5,
  bladeThickness: 1.2,
  depth: 3.6,
  beamBottom: 8,
  top: 9.8,
  doorWidth: 5,
  doorHeight: 3.4,
} as const

export type SideRole =
  | 'gallery'
  | 'entrance'
  | 'welcome'
  | 'timeline'
  | 'map'
  | 'plaque-founded'
  | 'plaque-brand'

export const SIDE_ROLES: readonly SideRole[] = [
  'welcome',
  'gallery',
  'timeline',
  'gallery',
  'plaque-brand',
  'gallery',
  'entrance',
  'gallery',
  'plaque-founded',
  'gallery',
  'map',
  'gallery',
]

export const GALLERY_SIDES: readonly number[] = [7, 9, 11, 1, 3, 5]
export const ENTRANCE_SIDE = 6

export const SUN = {
  azimuth: degrees(140),
  elevation: degrees(42),
  distance: 150,
} as const

export function sunPosition(): Vec3 {
  const horizontal = Math.cos(SUN.elevation) * SUN.distance
  return [
    Math.sin(SUN.azimuth) * horizontal,
    Math.sin(SUN.elevation) * SUN.distance,
    -Math.cos(SUN.azimuth) * horizontal,
  ]
}

export const INSTALLATION = {
  plinthRadius: 5.8,
  topRadius: 4.9,
  fieldRadius: 5,
  fieldCenter: 8.9,
  amplitude: 1.15,
  threadTop: 17.5,
} as const

export const SITE = {
  plazaRadius: 66,
  approachHalfWidth: 12,
  approachEnd: 126,
  poolInner: 4.4,
  poolOuter: 10.4,
  poolStart: 46,
  poolEnd: 98,
  bollardX: 3.4,
} as const
