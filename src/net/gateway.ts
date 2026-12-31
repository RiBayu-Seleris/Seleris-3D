import type { SeatReservation } from '@colyseus/sdk'
import { PROTOCOL_VERSION } from '../../shared/protocol'

export interface GuestSession {
  readonly sessionId: string
  readonly displayName: string
  readonly expiresAt: number
  readonly token: string
}

export class GatewayError extends Error {
  readonly status: number
  readonly retryAfterMs?: number

  constructor(status: number, retryAfterMs?: number) {
    super(`gateway ${status}`)
    this.status = status
    this.retryAfterMs = retryAfterMs
  }
}

async function post<T>(base: string, path: string, body: unknown, token?: string): Promise<T> {
  const response = await fetch(new URL(path, base), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
    credentials: 'omit',
    cache: 'no-store',
  })
  if (!response.ok) {
    const retry = Number(response.headers.get('Retry-After'))
    throw new GatewayError(response.status, Number.isFinite(retry) && retry > 0 ? retry * 1000 : undefined)
  }
  return (await response.json()) as T
}

function isSession(value: unknown): value is GuestSession {
  const shape = value as Partial<GuestSession> | null
  return (
    typeof shape?.sessionId === 'string' &&
    typeof shape.displayName === 'string' &&
    typeof shape.expiresAt === 'number' &&
    typeof shape.token === 'string'
  )
}

export async function openSession(base: string, displayName: string, previous?: GuestSession): Promise<GuestSession> {
  const session = await post<unknown>(base, '/v1/session', { displayName }, previous?.token)
  if (!isSession(session)) throw new GatewayError(502)
  return session
}

export async function reserveSeat(base: string, session: GuestSession, zoneId: string): Promise<SeatReservation> {
  const result = await post<{ reservation?: SeatReservation }>(base, '/v1/join', { protocolVersion: PROTOCOL_VERSION, zoneId }, session.token)
  if (!result.reservation) throw new GatewayError(502)
  return result.reservation
}
