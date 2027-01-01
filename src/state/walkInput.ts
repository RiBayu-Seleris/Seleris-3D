import { clamp } from '../lib/math'

export interface WalkAxes {
  forward: number
  strafe: number
  turn: number
  pitch: number
  sprint: boolean
}

export const MOVEMENT_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
])

const pressed = new Set<string>()
const stick = { forward: 0, strafe: 0, sprint: false }

export function pressKey(code: string): void {
  pressed.add(code)
}

export function releaseKey(code: string): void {
  pressed.delete(code)
}

export function releaseAll(): void {
  pressed.clear()
  stick.forward = 0
  stick.strafe = 0
  stick.sprint = false
}

export function setStick(forward: number, strafe: number, sprint = false): void {
  stick.forward = clamp(forward, -1, 1)
  stick.strafe = clamp(strafe, -1, 1)
  stick.sprint = sprint && (stick.forward !== 0 || stick.strafe !== 0)
}

function axis(positive: boolean, negative: boolean): number {
  return (positive ? 1 : 0) - (negative ? 1 : 0)
}

export function readWalkInput(out: WalkAxes): WalkAxes {
  out.forward = clamp(axis(pressed.has('KeyW'), pressed.has('KeyS')) + stick.forward, -1, 1)
  out.strafe = clamp(axis(pressed.has('KeyD'), pressed.has('KeyA')) + stick.strafe, -1, 1)
  out.turn = axis(pressed.has('ArrowRight'), pressed.has('ArrowLeft'))
  out.pitch = axis(pressed.has('ArrowUp'), pressed.has('ArrowDown'))
  out.sprint = pressed.has('ShiftLeft') || pressed.has('ShiftRight') || stick.sprint
  return out
}
