import type { matchMaker } from '@colyseus/core'
import type { RejectReason, ServerMessage } from '../../shared/protocol.ts'
import { objectValue } from './config.ts'
import { UUID_PATTERN } from './sessions.ts'

export const MESSAGE_CHANNEL = 'message'
export const INVITATION_CHANNEL = 'invitation'
export const TRAVEL_SEAT_CHANNEL = 'travel-seat'
export const MAX_PAYLOAD_BYTES = 4096
export const REPLACED = 4100
export const RESERVATION_SECONDS = 5
export const INSTANCE_RETRY_MS = 1000

export interface Destination {
  zoneId: string
  meetingId?: string
}

export interface JoinRequest {
  zoneId?: string
  meetingId?: string
  invitationId?: string
  createMeeting?: boolean
}

export type SeatReservation = Awaited<ReturnType<typeof matchMaker.reserveSeatFor>>

export interface JoinResult extends Destination {
  reservation: SeatReservation
  expiresAt: number
}

export type Rejection = Extract<ServerMessage, { type: 'rejected' }>

export class JoinRejection extends Error {
  constructor(readonly reason: RejectReason, readonly retryAfterMs?: number) {
    super(reason)
  }

  messageBody(): Rejection {
    return { type: 'rejected', reason: this.reason, retryAfterMs: this.retryAfterMs }
  }
}

export function parseJoinRequest(input: unknown): JoinRequest {
  const body = objectValue(input)
  if (!body) throw new JoinRejection('invalid')
  const { zoneId, meetingId, invitationId, createMeeting } = body
  if (zoneId !== undefined && (typeof zoneId !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(zoneId))) {
    throw new JoinRejection('invalid')
  }
  if (meetingId !== undefined && (typeof meetingId !== 'string' || !UUID_PATTERN.test(meetingId))) {
    throw new JoinRejection('invalid')
  }
  if (invitationId !== undefined && (typeof invitationId !== 'string' || !UUID_PATTERN.test(invitationId) || !meetingId)) {
    throw new JoinRejection('invalid')
  }
  if (createMeeting !== undefined && (typeof createMeeting !== 'boolean' || (createMeeting && (!zoneId || meetingId)))) {
    throw new JoinRejection('invalid')
  }
  return { zoneId, meetingId, invitationId, createMeeting }
}

export function destinationKey({ zoneId, meetingId }: Destination): string {
  return meetingId ? `${zoneId}:${meetingId}` : zoneId
}
