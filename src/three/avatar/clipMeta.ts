export const GAIT_NAMES = ['walk', 'walkFast', 'run', 'sprint'] as const
export type GaitName = (typeof GAIT_NAMES)[number]

export interface GaitClip {
  readonly name: GaitName
  readonly speed: number
  readonly cycle: number
}

export interface TurnClip {
  readonly angle: number
  readonly duration: number
  readonly curve: readonly number[]
}

export interface ClipMeta {
  readonly legLength: number
  readonly gaits: readonly GaitClip[]
  readonly turnLeft: TurnClip
  readonly turnRight: TurnClip
}

type Shape = Record<string, unknown>

function isShape(value: unknown): value is Shape {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function positive(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

function readTurn(value: unknown): TurnClip | null {
  if (!isShape(value)) return null
  const duration = positive(value.duration)
  const angle = value.angle
  const curve = value.curve
  if (duration === null || typeof angle !== 'number' || !Number.isFinite(angle) || Math.abs(angle) < 0.1) return null
  if (!Array.isArray(curve) || curve.length < 2 || !curve.every((entry) => typeof entry === 'number' && Number.isFinite(entry))) return null
  return { angle, duration, curve: curve as number[] }
}

export function readClipMeta(data: unknown): ClipMeta | null {
  if (!isShape(data) || !isShape(data.speeds) || !isShape(data.cycles) || !isShape(data.turns)) return null
  const legLength = positive(data.legLength)
  if (legLength === null) return null
  const gaits: GaitClip[] = []
  for (const name of GAIT_NAMES) {
    const speed = positive(data.speeds[name])
    const cycle = positive(data.cycles[name])
    if (speed === null || cycle === null) return null
    gaits.push({ name, speed, cycle })
  }
  gaits.sort((a, b) => a.speed - b.speed)
  const turnLeft = readTurn(data.turns.turnLeft)
  const turnRight = readTurn(data.turns.turnRight)
  if (!turnLeft || !turnRight || turnLeft.angle <= 0 || turnRight.angle >= 0) return null
  return { legLength, gaits, turnLeft, turnRight }
}

export function sampleCurve(turn: TurnClip, time: number): number {
  const { curve, duration } = turn
  const position = (Math.min(Math.max(time, 0), duration) / duration) * (curve.length - 1)
  const index = Math.min(Math.floor(position), curve.length - 2)
  const t = position - index
  return curve[index] + (curve[index + 1] - curve[index]) * t
}
