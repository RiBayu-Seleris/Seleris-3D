import { readFile } from 'node:fs/promises'
import { capacityProblems, type CapacityConfig } from '../../shared/capacity.ts'
import { SYNTHETIC_WORLD } from '../../shared/world/syntheticWorld.ts'
import type { WorldConfig } from '../../shared/world/types.ts'
import { validateWorldConfig } from '../../shared/world/validate.ts'

export function objectValue(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined
}

function validateCapacity(input: CapacityConfig): void {
  const { instance, interest, allocation } = input
  const numericFields = [
    instance.softLimit, instance.hardLimit, interest.cellSize, interest.viewRadius, interest.maxVisiblePeers,
    allocation.scaleOutRatio, allocation.drainAfterMs, allocation.reconnectGraceMs, input.tickHz, input.patchHz,
  ]
  const problems = capacityProblems(input)
  if (!numericFields.every(Number.isFinite)) problems.push('capacity numeric fields must be finite numbers')
  if (1000 / input.tickHz > 2 ** 31 - 1 || 1000 / input.patchHz > 2 ** 31 - 1) {
    problems.push('capacity tick and patch intervals exceed the supported timer range')
  }
  if (![instance.softLimit, instance.hardLimit, interest.maxVisiblePeers].every(Number.isSafeInteger)) {
    problems.push('capacity limits must be safe integers')
  }
  if (instance.basis !== 'provisional' && instance.basis !== 'load-test') {
    problems.push('capacity.instance.basis must be provisional or load-test')
  }
  if (instance.basis === 'load-test') {
    const evidence = instance.evidence
    if (!evidence || !Number.isSafeInteger(evidence.clients)
      || ![evidence.measuredAt, evidence.report, evidence.hardware].every((value) => typeof value === 'string' && value.trim())) {
      problems.push('capacity.instance.evidence fields must have the declared types')
    }
  }
  if (problems.length) throw new Error(problems.join('; '))
}

export function validateConfig(input: unknown): WorldConfig {
  const result = validateWorldConfig(input)
  if (!result.ok) throw new Error(result.problems.map((problem) => problem.replace(/ "[a-z0-9-]+" is duplicated$/, ' is duplicated')).join('; '))
  const config = result.config
  validateCapacity(config.capacity)
  if (!Number.isFinite(config.spawn.facing)) throw new Error('spawn.facing must be finite')
  return config
}

function parseConfig(text: string, name: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`${name} must contain valid JSON`)
  }
}

export async function readJsonConfig(path: string, name: string): Promise<unknown> {
  let text: string
  try {
    text = await readFile(path, 'utf8')
  } catch (error) {
    if (name === 'WORLD_CONFIG_PATH' && path === '../world.local/world.json' && objectValue(error)?.code === 'ENOENT') {
      throw new Error('run npm run walk-grid in the project root first')
    }
    throw new Error(`could not read ${name}`)
  }
  return parseConfig(text, name)
}

export async function loadConfig(env: NodeJS.ProcessEnv = process.env): Promise<WorldConfig> {
  let world: unknown = env.WORLD_CONFIG_PATH
    ? await readJsonConfig(env.WORLD_CONFIG_PATH, 'WORLD_CONFIG_PATH')
    : SYNTHETIC_WORLD
  if (env.CAPACITY_CONFIG_JSON !== undefined) {
    const source = objectValue(world)
    if (!source) throw new Error('world config must be an object')
    world = { ...source, capacity: parseConfig(env.CAPACITY_CONFIG_JSON, 'CAPACITY_CONFIG_JSON') }
  }
  return validateConfig(world)
}
