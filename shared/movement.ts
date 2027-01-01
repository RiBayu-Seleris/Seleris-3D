export interface MoveIntent {
  readonly forward: number
  readonly strafe: number
  readonly yaw: number
  readonly sprint: boolean
  readonly facing?: number
}

export interface BodyState {
  readonly x: number
  readonly z: number
  readonly yaw: number
}

export interface MoveLimits {
  readonly walkSpeed: number
  readonly runSpeed: number
  readonly maxStepSeconds: number
}

export type StepConstraint = (fromX: number, fromZ: number, toX: number, toZ: number) => readonly [number, number]

export const DEFAULT_MOVE_LIMITS: MoveLimits = { walkSpeed: 2, runSpeed: 4.6, maxStepSeconds: 0.25 }

const FULL_TURN = Math.PI * 2

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(-1, Math.min(1, value))
}

export function wrapAngle(angle: number): number {
  if (!Number.isFinite(angle)) return 0
  const wrapped = ((((angle + Math.PI) % FULL_TURN) + FULL_TURN) % FULL_TURN) - Math.PI
  return wrapped === -Math.PI ? Math.PI : wrapped
}

export function stepBody(
  body: BodyState,
  intent: MoveIntent,
  elapsedSeconds: number,
  limits: MoveLimits = DEFAULT_MOVE_LIMITS,
  constrain?: StepConstraint,
): BodyState {
  const dt = Number.isFinite(elapsedSeconds) ? Math.max(0, Math.min(elapsedSeconds, limits.maxStepSeconds)) : 0
  const yaw = wrapAngle(intent.yaw)
  let forward = clampUnit(intent.forward)
  let strafe = clampUnit(intent.strafe)
  const length = Math.hypot(forward, strafe)
  if (length > 1) {
    forward /= length
    strafe /= length
  }
  const speed = intent.sprint ? limits.runSpeed : limits.walkSpeed
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  const toX = body.x + (sin * forward + cos * strafe) * speed * dt
  const toZ = body.z + (-cos * forward + sin * strafe) * speed * dt
  const [x, z] = constrain ? constrain(body.x, body.z, toX, toZ) : [toX, toZ]
  return { x, z, yaw }
}

export interface PlanarInput {
  readonly forward: number
  readonly strafe: number
}

export function reframeIntent(forward: number, strafe: number, fromYaw: number, toYaw: number): PlanarInput {
  const along = clampUnit(forward)
  const across = clampUnit(strafe)
  const length = Math.hypot(along, across)
  const scale = length > 1 ? 1 / length : 1
  const turn = wrapAngle(fromYaw - toYaw)
  const cos = Math.cos(turn)
  const sin = Math.sin(turn)
  return { forward: (along * cos - across * sin) * scale, strafe: (along * sin + across * cos) * scale }
}

export function maxTravel(elapsedSeconds: number, limits: MoveLimits = DEFAULT_MOVE_LIMITS): number {
  return Math.max(0, Math.min(elapsedSeconds, limits.maxStepSeconds)) * limits.runSpeed
}
