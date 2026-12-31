export type CapacityBasis = 'provisional' | 'load-test'
export type CapacityState = 'open' | 'filling' | 'full'

export interface LoadTestEvidence {
  readonly measuredAt: string
  readonly report: string
  readonly clients: number
  readonly hardware: string
}

export interface InstanceCapacity {
  readonly softLimit: number
  readonly hardLimit: number
  readonly basis: CapacityBasis
  readonly evidence?: LoadTestEvidence
}

export interface InterestConfig {
  readonly cellSize: number
  readonly viewRadius: number
  readonly maxVisiblePeers: number
}

export interface AllocationConfig {
  readonly scaleOutRatio: number
  readonly drainAfterMs: number
  readonly reconnectGraceMs: number
}

export interface CapacityConfig {
  readonly instance: InstanceCapacity
  readonly interest: InterestConfig
  readonly allocation: AllocationConfig
  readonly tickHz: number
  readonly patchHz: number
}

export function capacityProblems(config: CapacityConfig): string[] {
  const problems: string[] = []
  const { instance, interest, allocation } = config
  const positiveInteger = (value: number) => Number.isInteger(value) && value > 0
  if (!positiveInteger(instance.softLimit)) problems.push('capacity.instance.softLimit must be a positive integer')
  if (!positiveInteger(instance.hardLimit)) problems.push('capacity.instance.hardLimit must be a positive integer')
  if (instance.hardLimit < instance.softLimit) problems.push('capacity.instance.hardLimit must be >= softLimit')
  if (instance.basis === 'load-test') {
    const evidence = instance.evidence
    if (!evidence || !evidence.report || !evidence.measuredAt || !evidence.hardware)
      problems.push('capacity.instance.evidence is required when basis is load-test')
    else if (evidence.clients < instance.hardLimit)
      problems.push('capacity.instance.hardLimit exceeds the client count that was load-tested')
  }
  if (!(interest.cellSize > 0)) problems.push('capacity.interest.cellSize must be > 0')
  if (!(interest.viewRadius >= interest.cellSize)) problems.push('capacity.interest.viewRadius must be >= cellSize')
  if (!positiveInteger(interest.maxVisiblePeers)) problems.push('capacity.interest.maxVisiblePeers must be a positive integer')
  if (!(allocation.scaleOutRatio > 0 && allocation.scaleOutRatio <= 1))
    problems.push('capacity.allocation.scaleOutRatio must be in (0, 1]')
  if (!(allocation.drainAfterMs >= 0)) problems.push('capacity.allocation.drainAfterMs must be >= 0')
  if (!(allocation.reconnectGraceMs >= 0)) problems.push('capacity.allocation.reconnectGraceMs must be >= 0')
  if (!(config.tickHz > 0 && config.tickHz <= 120)) problems.push('capacity.tickHz must be in (0, 120]')
  if (!(config.patchHz > 0 && config.patchHz <= config.tickHz)) problems.push('capacity.patchHz must be in (0, tickHz]')
  return problems
}

export function capacityState(occupancy: number, config: CapacityConfig): CapacityState {
  const { softLimit, hardLimit } = config.instance
  if (occupancy >= hardLimit) return 'full'
  if (occupancy >= Math.ceil(softLimit * config.allocation.scaleOutRatio)) return 'filling'
  return 'open'
}

export function isCapacityVerified(config: CapacityConfig): boolean {
  return config.instance.basis === 'load-test' && capacityProblems(config).length === 0
}
