import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { expect, it } from 'vitest'
import type { AnchorSet } from '../../shared/anchors.ts'
import { DEFAULT_MOVE_LIMITS } from '../../shared/movement.ts'
import { encodeBits, type WalkGrid, type WalkGridLevel } from '../../shared/walkGrid.ts'
import { SYNTHETIC_WORLD } from '../../shared/world/syntheticWorld.ts'
import type { WorldConfig } from '../../shared/world/types.ts'
import { MESSAGE_CHANNEL } from '../src/wire.ts'
import { boot, fixtureDirectory, geometryFiles, move } from './helpers.ts'

const world: WorldConfig = {
  ...SYNTHETIC_WORLD,
  spawn: { zoneId: 'lobby', position: [0.125, 0, 0.125], facing: 0 },
  capacity: { ...SYNTHETIC_WORLD.capacity, tickHz: 2, patchHz: 2 },
}

function layer(level: number, rows: string[]): WalkGridLevel {
  const columns = rows[0].length
  const cells = new Uint8Array(Math.ceil(columns * rows.length / 8))
  for (const [row, line] of rows.entries()) {
    for (const [column, cell] of Array.from(line).entries()) {
      const index = row * columns + column
      if (cell === '.') cells[index >> 3] |= 1 << (index & 7)
    }
  }
  return { level, floorY: level * 6, originX: 0, originZ: 0, columns, rows: rows.length, cells: encodeBits(cells) }
}

const ground = layer(0, Array<string>(8).fill('.#......'))
const upper = layer(1, Array<string>(8).fill('........'))
const grid: WalkGrid = { schemaVersion: 1, cellSize: 0.25, levels: [ground, upper] }

it.each([
  [{ ...grid, cellSize: '0.25' }, 'version 1 walk grid'],
  [{ ...grid, levels: [{ ...ground, cells: '::::' }, upper] }, 'invalid cell bitset'],
  [{ ...grid, levels: [{ ...ground, cells: '' }, upper] }, 'invalid cell bitset'],
  [{ ...grid, levels: [{ ...ground, columns: 2 ** 31 }, upper] }, 'unsupported grid dimensions'],
  [{ ...grid, levels: [ground, ground, upper] }, 'duplicate levels'],
  [{ ...grid, levels: [ground] }, 'cover every public zone level'],
  ['{', 'WALK_GRID_PATH must contain valid JSON'],
])('refuses to boot with an invalid walk grid %#', async (input, error) => {
  const env = await geometryFiles({ grid: input })
  await expect(boot(world, env)).rejects.toThrow(error as string)
})

it('refuses to boot with malformed anchor JSON or an unsupported anchor schema', async () => {
  const malformed = await geometryFiles({ anchors: '{"anchors":' })
  await expect(boot(world, malformed)).rejects.toThrow('ANCHORS_PATH must contain valid JSON')
  const unsupported = await geometryFiles({ anchors: { schemaVersion: 2, anchors: [] } })
  await expect(boot(world, unsupported)).rejects.toThrow('version 1 anchor set')
})

it('drops and counts invalid anchors, using each anchor zone’s own walk level', async () => {
  const valid = { id: 'lobby-valid', zoneId: 'lobby', x: 0.125, z: 0.125, yaw: 0.25 }
  const upperAnchor = { ...valid, id: 'upper-valid', zoneId: 'meeting-a', x: 0.375 }
  const invalid = [
    { ...valid, id: 'Invalid' }, { ...valid, id: 'wrong-zone', zoneId: 'missing' },
    { ...valid, id: 'wall', x: 0.375 }, { ...valid, id: 'out-of-bounds', x: -50 },
    { ...valid, id: 'bad-yaw', yaw: null }, { ...valid, z: 0.875 }, null,
  ]
  const env = await geometryFiles({ grid, anchors: { schemaVersion: 1, anchors: [valid, upperAnchor, ...invalid] } })
  const server = await boot(world, env)
  expect(await (await server.get('/metrics')).json()).toMatchObject({ invalidAnchors: invalid.length })
  const guest = await server.session()
  const meeting = await server.join(guest, { zoneId: 'meeting-a', createMeeting: true })
  await expect.poll(() => meeting.avatar(guest.sessionId)).toMatchObject({ x: upperAnchor.x, z: upperAnchor.z, yaw: upperAnchor.yaw })
  expect(await (await server.get('/v1/world')).text()).not.toContain(upperAnchor.id)
})

it('prevents a forged sprint from tunneling through a wall to a walkable cell', async () => {
  const server = await boot(world, await geometryFiles({ grid }))
  const guest = await server.session()
  const connection = await server.join(guest)
  const [x, , z] = world.spawn.position
  const sprintStep = DEFAULT_MOVE_LIMITS.runSpeed * DEFAULT_MOVE_LIMITS.maxStepSeconds
  connection.send(move(0, 0))
  await expect.poll(() => connection.messages).toContainEqual(expect.objectContaining({ type: 'ack', seq: 0 }))
  for (let seq = 1; seq <= 8; seq++) {
    connection.room.send(MESSAGE_CHANNEL, {
      type: 'move', seq, dt: 10000, x: x + sprintStep,
      intent: { forward: 0, strafe: 1, yaw: 0, sprint: true },
    })
  }
  await expect.poll(() => connection.messages).toContainEqual({ type: 'ack', seq: 8, x, z, yaw: 0 })

  connection.send(move(9, -1))
  await expect.poll(() => connection.messages).toContainEqual({ type: 'ack', seq: 9, x, z: z + sprintStep, yaw: 0 })
})

it('uses the first non-spawn-zone anchor and preserves the default and unanchored spawns', async () => {
  const first = { id: 'z-first', zoneId: 'gallery-a', x: 17, z: 2, yaw: 0.75 }
  const anchors: AnchorSet = { schemaVersion: 1, anchors: [
    { id: 'lobby-anchor', zoneId: 'lobby', x: 3, z: 4, yaw: 1 }, first,
    { ...first, id: 'a-second', x: 18 },
  ] }
  const server = await boot(SYNTHETIC_WORLD, await geometryFiles({ anchors }))
  const guest = await server.session()
  const lobby = await server.join(guest)
  await expect.poll(() => lobby.avatar(guest.sessionId)).toMatchObject({ x: 0, z: 4, yaw: 0 })
  const gallery = await server.join(guest, { zoneId: 'gallery-a' })
  await expect.poll(() => gallery.avatar(guest.sessionId)).toMatchObject({ x: first.x, z: first.z, yaw: first.yaw })
  const meeting = await server.join(guest, { zoneId: 'meeting-a', createMeeting: true })
  await expect.poll(() => meeting.avatar(guest.sessionId)).toMatchObject({ x: 0, z: 0, yaw: 0 })
})

it('prints the one-line setup instruction if the local world file is missing', async () => {
  const directory = await fixtureDirectory()
  const index = fileURLToPath(new URL('../src/index.ts', import.meta.url))
  const loader = import.meta.resolve('tsx')
  await expect(promisify(execFile)(process.execPath, ['--import', loader, index], {
    cwd: directory,
    env: { WORLD_CONFIG_PATH: '../world.local/world.json', TSX_DISABLE_CACHE: '1' },
    timeout: 5000,
  })).rejects.toMatchObject({ code: 1, stdout: '', stderr: 'run npm run walk-grid in the project root first\n' })
})
