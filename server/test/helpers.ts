import { Client } from '@colyseus/sdk'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect } from 'vitest'
import { PROTOCOL_VERSION, type ClientMessage, type ServerMessage } from '../../shared/protocol.ts'
import { SYNTHETIC_WORLD } from '../../shared/world/syntheticWorld.ts'
import type { ZoneState } from '../src/avatars.ts'
import { startServer } from '../src/gateway.ts'
import type { GuestClaims } from '../src/sessions.ts'
import type { Invitation } from '../src/storage.ts'
import { INVITATION_CHANNEL, MESSAGE_CHANNEL, TRAVEL_SEAT_CHANNEL, type JoinRequest, type JoinResult } from '../src/wire.ts'

const cleanup: (() => Promise<void>)[] = []

afterEach(async () => {
  for (const close of cleanup.splice(0).reverse()) await close()
})

export async function fixtureDirectory(): Promise<string> {
  const directory = await mkdtemp(fileURLToPath(new URL('../node_modules/.geometry-', import.meta.url)))
  cleanup.push(() => rm(directory, { recursive: true, force: true }))
  return directory
}

export async function geometryFiles(inputs: { grid?: unknown; anchors?: unknown }): Promise<NodeJS.ProcessEnv> {
  const directory = await fixtureDirectory()
  const env: NodeJS.ProcessEnv = {}
  const files = [
    ['WALK_GRID_PATH', 'walk-grid.json', inputs.grid], ['ANCHORS_PATH', 'anchors.json', inputs.anchors],
  ] as const
  for (const [key, name, input] of files) {
    if (input === undefined) continue
    const path = join(directory, name)
    await writeFile(path, typeof input === 'string' ? input : JSON.stringify(input))
    env[key] = path
  }
  return env
}

export type GuestSession = GuestClaims & { token: string }

export async function boot(world = SYNTHETIC_WORLD, env: NodeJS.ProcessEnv = {}) {
  const server = await startServer({ world, env: { NODE_ENV: 'test', FRONTEND_ORIGIN: 'http://localhost:5173', ...env } })
  cleanup.push(server.close)

  const post = (path: string, body?: unknown, token?: string) => fetch(server.url + path, {
    method: 'POST', signal: AbortSignal.timeout(3000),
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const get = (path: string) => fetch(server.url + path, { signal: AbortSignal.timeout(3000) })
  const session = async (name = 'Test Guest') => {
    const response = await post('/v1/session', { displayName: name })
    expect(response.status).toBe(200)
    return await response.json() as GuestSession
  }
  const request = (guest: GuestSession, destination: JoinRequest = {}) => post('/v1/join', {
    protocolVersion: PROTOCOL_VERSION, ...destination,
  }, guest.token)
  const reserve = async (guest: GuestSession, destination: JoinRequest = {}) => {
    const response = await request(guest, destination)
    expect(response.status, response.status === 200 ? undefined : await response.text()).toBe(200)
    return await response.json() as JoinResult
  }
  const connect = async (ticket: JoinResult) => {
    const room = await new Client(server.url).consumeSeatReservation<ZoneState>(ticket.reservation)
    room.reconnection.enabled = false
    const messages: ServerMessage[] = []
    const invitations: Invitation[] = []
    const travelSeats: JoinResult[] = []
    room.onMessage(MESSAGE_CHANNEL, (message: ServerMessage) => messages.push(message))
    room.onMessage(INVITATION_CHANNEL, (invitation: Invitation) => invitations.push(invitation))
    room.onMessage(TRAVEL_SEAT_CHANNEL, (seat: JoinResult) => travelSeats.push(seat))
    return {
      room, ticket, messages, invitations, travelSeats,
      send: (message: ClientMessage) => room.send(MESSAGE_CHANNEL, message),
      avatar: (sessionId: string) => room.state?.avatars?.get(sessionId),
    }
  }
  return {
    ...server, post, get, session, request, reserve, connect,
    join: async (guest: GuestSession, destination?: JoinRequest) => connect(await reserve(guest, destination)),
  }
}

export type JoinedRoom = Awaited<ReturnType<Awaited<ReturnType<typeof boot>>['connect']>>

export function waitForMessage<T extends ServerMessage['type']>(connection: JoinedRoom, type: T) {
  return expect.poll(() => connection.messages.some((message) => message.type === type)).toBe(true)
}

export function move(seq: number, forward: number, sprint = true): ClientMessage {
  return { type: 'move', seq, intent: { forward, strafe: 0, yaw: 0, sprint } }
}
