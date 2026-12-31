import { randomUUID } from 'node:crypto'
import type { PublicWorld } from '../../shared/world/types.ts'
import type { Guest } from './sessions.ts'
import type { InvitationStore, Location, Meeting, MeetingStore } from './storage.ts'
import { JoinRejection, type Destination, type JoinRequest } from './wire.ts'

const INVITATION_TTL_MS = 120_000

interface Admission {
  destination: Destination
  newMeeting?: Meeting
  invitationId?: string
}

export class MeetingAccess {
  constructor(
    private readonly world: PublicWorld,
    private readonly meetings: MeetingStore,
    private readonly invitations: InvitationStore,
  ) {}

  async authorize(guest: Guest, request: JoinRequest, location: Location | undefined): Promise<Admission> {
    const meetingId = request.meetingId ?? (request.zoneId === undefined ? location?.meetingId : undefined)
    if (meetingId) {
      const meeting = await this.meetings.get(meetingId)
      if (!meeting || (request.zoneId !== undefined && meeting.zoneId !== request.zoneId)) throw new JoinRejection('auth')
      const destination = { zoneId: meeting.zoneId, meetingId }
      if (meeting.hostId === guest.sessionId || location?.meetingId === meetingId) return { destination }
      const invitationId = request.invitationId
      if (!invitationId || !await this.invitations.isValid(invitationId, guest.sessionId, meetingId, Date.now())) {
        throw new JoinRejection('auth')
      }
      return { destination, invitationId }
    }

    const zoneId = request.zoneId ?? location?.zoneId ?? this.world.spawnZone
    const zone = this.world.zones.find((entry) => entry.id === zoneId)
    if (!zone) throw new JoinRejection('auth')
    if (zone.kind !== 'meeting' && !request.createMeeting) return { destination: { zoneId } }
    if (zone.kind !== 'meeting' || !request.createMeeting) throw new JoinRejection('auth')
    const destination = { zoneId, meetingId: randomUUID() }
    return { destination, newMeeting: { ...destination, hostId: guest.sessionId } }
  }

  async commit(guest: Guest, admission: Admission): Promise<void> {
    if (admission.invitationId && admission.destination.meetingId && !await this.invitations.consume(
      admission.invitationId, guest.sessionId, admission.destination.meetingId, Date.now(),
    )) throw new JoinRejection('auth')
    if (admission.newMeeting) await this.meetings.save(admission.newMeeting)
  }

  async invite(fromSessionId: string, targetId: string, zoneId: string, source: Destination) {
    const meeting = source.meetingId ? await this.meetings.get(source.meetingId) : undefined
    if (!meeting || meeting.hostId !== fromSessionId || meeting.zoneId !== zoneId || targetId === fromSessionId) {
      throw new JoinRejection('auth')
    }
    return this.invitations.issue({
      fromSessionId, targetId, zoneId, meetingId: meeting.meetingId, expiresAt: Date.now() + INVITATION_TTL_MS,
    })
  }

  expire(now: number): Promise<void> {
    return this.invitations.expire(now)
  }
}
