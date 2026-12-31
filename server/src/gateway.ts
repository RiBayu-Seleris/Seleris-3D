import { LocalDriver, LocalPresence, matchMaker } from '@colyseus/core'
import Fastify from 'fastify'
import { isCapacityVerified } from '../../shared/capacity.ts'
import { isCompatibleProtocol, type RejectReason } from '../../shared/protocol.ts'
import type { WorldConfig } from '../../shared/world/types.ts'
import { Admissions, ROOM_NAME } from './admissions.ts'
import { loadConfig, objectValue, validateConfig } from './config.ts'
import { MeteredTransport, Metrics } from './metrics.ts'
import { sessionTokens, UUID_PATTERN } from './sessions.ts'
import { MemoryInvitations, MemoryMeetings, MemoryPresence, type InvitationStore, type MeetingStore, type Presence } from './storage.ts'
import { JoinRejection, MAX_PAYLOAD_BYTES, parseJoinRequest } from './wire.ts'
import { loadWorldGeometry } from './world-geometry.ts'
import { ZoneRoom } from './zone-room.ts'

interface ServerOptions {
  port?: number
  host?: string
  env?: NodeJS.ProcessEnv
  world?: unknown
  presence?: Presence
  meetings?: MeetingStore
  invitations?: InvitationStore
}

const REJECTION_STATUS: Record<RejectReason, number> = { auth: 401, protocol: 426, invalid: 400, rate: 429, capacity: 503 }

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

export interface OriginPolicy {
  frontendOrigin?: string
  allowLoopback: boolean
}

function isLoopbackOrigin(origin: string): boolean {
  try {
    const url = new URL(origin)
    return url.protocol === 'http:' && url.origin === origin && LOOPBACK_HOSTS.has(url.hostname)
  } catch {
    return false
  }
}

export function originAllowed(origin: string | null | undefined, host: string | null | undefined, policy: OriginPolicy): boolean {
  if (origin == null || origin === policy.frontendOrigin) return true
  if (policy.allowLoopback && isLoopbackOrigin(origin)) return true
  return Boolean(host) && (origin === `http://${host}` || origin === `https://${host}`)
}

function originPolicy(env: NodeJS.ProcessEnv): OriginPolicy {
  const allowLoopback = env.ALLOW_LOOPBACK_ORIGINS === '1'
  if (allowLoopback && env.NODE_ENV === 'production') throw new Error('ALLOW_LOOPBACK_ORIGINS is not allowed in production')
  return { frontendOrigin: frontendOrigin(env), allowLoopback }
}

function frontendOrigin(env: NodeJS.ProcessEnv): string | undefined {
  if (env.FRONTEND_ORIGIN === undefined) return
  const url = new URL(env.FRONTEND_ORIGIN)
  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== env.FRONTEND_ORIGIN) {
    throw new Error('FRONTEND_ORIGIN must be a single HTTP or HTTPS origin')
  }
  return url.origin
}

function bearer(header: string | undefined): string | undefined {
  return header === undefined ? undefined : /^Bearer (\S+)$/i.exec(header)?.[1]
}

function capacityStatus(world: WorldConfig) {
  return { basis: world.capacity.instance.basis, verified: isCapacityVerified(world.capacity) }
}

export async function startServer(options: ServerOptions = {}) {
  const env = options.env ?? process.env
  const world = options.world === undefined ? await loadConfig(env) : validateConfig(options.world)
  const geometry = await loadWorldGeometry(world, env)
  if (geometry.invalidAnchors > 0) console.warn(`Dropped ${geometry.invalidAnchors} invalid anchors`)
  const allowedOrigin = originPolicy(env)
  const capacity = capacityStatus(world)
  const tokens = sessionTokens(env)
  const metrics = new Metrics()
  const admissions = new Admissions(
    world, geometry, metrics, options.presence ?? new MemoryPresence(),
    options.meetings ?? new MemoryMeetings(), options.invitations ?? new MemoryInvitations(),
  )
  const app = Fastify({ bodyLimit: MAX_PAYLOAD_BYTES })
  const localPresence = new LocalPresence()
  const driver = new LocalDriver()
  let accepting = true
  const transport = new MeteredTransport(metrics, {
    noServer: true,
    maxPayload: MAX_PAYLOAD_BYTES,
    perMessageDeflate: false,
    beforeUpgrade: (request) => {
      if (!originAllowed(request.headers.get('origin'), request.headers.get('host'), allowedOrigin)) {
        return new Response(null, { status: 403 })
      }
      const url = new URL(request.url)
      const route = /^\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_-]+)$/.exec(url.pathname)
      const connectionId = url.searchParams.get('sessionId') ?? ''
      if (!accepting || !route || route[1] !== matchMaker.processId || !UUID_PATTERN.test(connectionId)
        || !matchMaker.getLocalRoomById(route[2])?.hasReservedSeat(connectionId)) {
        return new Response(null, { status: 401 })
      }
    },
  })
  matchMaker.setHealthChecksEnabled(false)
  await matchMaker.setup(localPresence, driver, undefined, async () => matchMaker.processId)
  matchMaker.defineRoomType(ROOM_NAME, ZoneRoom, { admissions })
  await matchMaker.accept()
  transport.attachToServer(app.server)

  const sweep = setInterval(() => {
    void admissions.sweep().catch((error: unknown) => app.log.error(error))
  }, 100).unref()
  app.addHook('preClose', async () => {
    accepting = false
    clearInterval(sweep)
    try {
      await admissions.close()
      await matchMaker.gracefullyShutdown()
    } finally {
      transport.shutdown()
      matchMaker.removeRoomType(ROOM_NAME)
      localPresence.shutdown()
      driver.shutdown()
    }
  })

  app.addHook('onRequest', async (request, reply) => {
    const { origin, host } = request.headers
    if (!originAllowed(origin, host, allowedOrigin)) return reply.code(403).send({ type: 'rejected', reason: 'auth' })
    if (origin !== undefined) reply.header('Access-Control-Allow-Origin', origin).header('Vary', 'Origin')
  })
  app.options('/v1/*', async (_request, reply) => reply.code(204)
    .header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    .header('Access-Control-Allow-Headers', 'Authorization, Content-Type').send())

  app.get('/healthz', async () => ({ status: 'ok', capacity }))
  app.get('/metrics', async () => ({
    capacity, instances: admissions.instanceCount, invalidAnchors: geometry.invalidAnchors, ...metrics.counters(),
  }))
  app.get('/v1/world', async () => admissions.publicWorld)

  app.post('/v1/session', async (request, reply) => {
    reply.header('Cache-Control', 'no-store')
    const authorization = request.headers.authorization
    const existing = tokens.verify(bearer(authorization))
    if (authorization !== undefined && !existing) return reply.code(401).send(new JoinRejection('auth').messageBody())
    return tokens.issue(objectValue(request.body)?.displayName, existing)
  })

  app.post('/v1/join', async (request, reply) => {
    reply.header('Cache-Control', 'no-store')
    try {
      const guest = tokens.verify(bearer(request.headers.authorization))
      if (!guest) throw new JoinRejection('auth')
      if (!isCompatibleProtocol(objectValue(request.body)?.protocolVersion)) throw new JoinRejection('protocol')
      return await admissions.reserve(guest, parseJoinRequest(request.body))
    } catch (error) {
      if (!(error instanceof JoinRejection)) throw error
      if (error.retryAfterMs !== undefined) reply.header('Retry-After', Math.ceil(error.retryAfterMs / 1000))
      return reply.code(REJECTION_STATUS[error.reason]).send(error.messageBody())
    }
  })

  app.post('/v1/media/token', async (_request, reply) => reply.header('Cache-Control', 'no-store')
    .code(503).send({ error: 'media-disabled' }))

  try {
    const url = await app.listen({ port: options.port ?? 0, host: options.host ?? '127.0.0.1' })
    return { url, metrics, close: () => app.close() }
  } catch (error) {
    await app.close()
    throw error
  }
}
