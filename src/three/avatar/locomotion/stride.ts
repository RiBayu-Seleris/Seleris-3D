export const START_PHASE = 0.3

export function wrapPhase(phase: number): number {
  if (!Number.isFinite(phase)) return START_PHASE
  return ((phase % 1) + 1) % 1
}
