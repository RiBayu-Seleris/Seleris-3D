import { capacityProblems, type CapacityConfig } from '../capacity.ts'
import type { Bounds, Vec3, WorldConfig } from './types.ts'

export type ValidationResult = { readonly ok: true; readonly config: WorldConfig } | { readonly ok: false; readonly problems: string[] }

type Shape = Record<string, unknown>

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/
const ZONE_KINDS = new Set(['lobby', 'gallery', 'meeting', 'service'])
const VISIBILITIES = new Set(['public', 'internal'])

function isShape(value: unknown): value is Shape {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isVec3(value: unknown): value is Vec3 {
  return Array.isArray(value) && value.length === 3 && value.every((n) => typeof n === 'number' && Number.isFinite(n))
}

function isBounds(value: unknown): value is Bounds {
  if (!isShape(value) || !isVec3(value.min) || !isVec3(value.max)) return false
  return value.min.every((n, axis) => n < (value.max as Vec3)[axis])
}

function isText(value: unknown): boolean {
  return isShape(value) && typeof value.id === 'string' && value.id.length > 0 && typeof value.en === 'string' && value.en.length > 0
}

function list(source: Shape, key: string, problems: string[]): Shape[] {
  const value = source[key]
  if (!Array.isArray(value)) {
    problems.push(`${key} must be an array`)
    return []
  }
  return value.filter((item, index) => {
    if (isShape(item)) return true
    problems.push(`${key}[${index}] must be an object`)
    return false
  })
}

function collectIds(items: Shape[], key: string, problems: string[], seen: Set<string>): void {
  items.forEach((item, index) => {
    const id = item.id
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) problems.push(`${key}[${index}].id is invalid`)
    else if (seen.has(id)) problems.push(`${key}[${index}].id "${id}" is duplicated`)
    else seen.add(id)
  })
}

function checkMedia(media: unknown, problems: string[]): void {
  if (!isShape(media)) {
    problems.push('media must be an object')
    return
  }
  for (const key of ['proximityVoice', 'video', 'serverEnforcedSubscriptions'])
    if (typeof media[key] !== 'boolean') problems.push(`media.${key} must be a boolean`)
  if (media.recording !== false) problems.push('media.recording must be false until a recording policy exists')
  if ((media.proximityVoice === true || media.video === true) && media.serverEnforcedSubscriptions !== true)
    problems.push('media features require serverEnforcedSubscriptions')
}

export function validateWorldConfig(input: unknown): ValidationResult {
  const problems: string[] = []
  if (!isShape(input)) return { ok: false, problems: ['config must be an object'] }
  if (input.schemaVersion !== 1) problems.push('schemaVersion must be 1')
  if (typeof input.worldId !== 'string' || !ID_PATTERN.test(input.worldId)) problems.push('worldId is invalid')
  if (!Number.isInteger(input.revision) || (input.revision as number) < 0) problems.push('revision must be a non-negative integer')

  const zones = list(input, 'zones', problems)
  const portals = list(input, 'portals', problems)
  const seats = list(input, 'seats', problems)
  const zoneIds = new Set<string>()
  collectIds(zones, 'zones', problems, zoneIds)
  collectIds(portals, 'portals', problems, new Set())
  collectIds(seats, 'seats', problems, new Set())

  zones.forEach((zone, index) => {
    if (!ZONE_KINDS.has(zone.kind as string)) problems.push(`zones[${index}].kind is invalid`)
    if (!VISIBILITIES.has(zone.visibility as string)) problems.push(`zones[${index}].visibility is invalid`)
    if (!isText(zone.title)) problems.push(`zones[${index}].title needs id and en text`)
    if (!Number.isInteger(zone.level)) problems.push(`zones[${index}].level must be an integer`)
    if (!isBounds(zone.bounds)) problems.push(`zones[${index}].bounds must have min < max on every axis`)
  })
  portals.forEach((portal, index) => {
    if (!zoneIds.has(portal.from as string)) problems.push(`portals[${index}].from references an unknown zone`)
    if (!zoneIds.has(portal.to as string)) problems.push(`portals[${index}].to references an unknown zone`)
    if (portal.from === portal.to) problems.push(`portals[${index}] must connect two different zones`)
    if (!isVec3(portal.position)) problems.push(`portals[${index}].position must be a finite vec3`)
  })
  seats.forEach((seat, index) => {
    if (!zoneIds.has(seat.zoneId as string)) problems.push(`seats[${index}].zoneId references an unknown zone`)
    if (!isVec3(seat.position)) problems.push(`seats[${index}].position must be a finite vec3`)
    if (typeof seat.facing !== 'number' || !Number.isFinite(seat.facing)) problems.push(`seats[${index}].facing must be finite`)
  })

  const spawn = input.spawn
  if (!isShape(spawn) || !isVec3(spawn.position) || typeof spawn.facing !== 'number') problems.push('spawn is invalid')
  else {
    const zone = zones.find((item) => item.id === spawn.zoneId)
    if (!zone) problems.push('spawn.zoneId references an unknown zone')
    else if (zone.visibility !== 'public') problems.push('spawn must be in a public zone')
  }

  checkMedia(input.media, problems)
  if (!isShape(input.capacity)) problems.push('capacity must be an object')
  else {
    try {
      problems.push(...capacityProblems(input.capacity as unknown as CapacityConfig))
    } catch {
      problems.push('capacity is malformed')
    }
  }

  return problems.length > 0 ? { ok: false, problems } : { ok: true, config: input as unknown as WorldConfig }
}
