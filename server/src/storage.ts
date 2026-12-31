import { randomUUID } from 'node:crypto'
import type { Destination } from './wire.ts'

export interface Location extends Destination {
  instanceId: string
  connectionId: string
  reconnectUntil?: number
}

export interface Presence {
  get(sessionId: string, now: number): Promise<Location | undefined>
  activate(sessionId: string, location: Location): Promise<Location | undefined>
  leave(sessionId: string, connectionId: string, reconnectUntil?: number): Promise<void>
  expire(now: number): Promise<void>
}

export class MemoryPresence implements Presence {
  private readonly locations = new Map<string, Location>()

  async get(sessionId: string, now: number): Promise<Location | undefined> {
    const location = this.locations.get(sessionId)
    if (location?.reconnectUntil !== undefined && location.reconnectUntil <= now) {
      this.locations.delete(sessionId)
      return
    }
    return location
  }

  async activate(sessionId: string, location: Location): Promise<Location | undefined> {
    const previous = this.locations.get(sessionId)
    this.locations.set(sessionId, location)
    return previous
  }

  async leave(sessionId: string, connectionId: string, reconnectUntil?: number): Promise<void> {
    const current = this.locations.get(sessionId)
    if (current?.connectionId !== connectionId) return
    if (reconnectUntil === undefined) this.locations.delete(sessionId)
    else this.locations.set(sessionId, { ...current, reconnectUntil })
  }

  async expire(now: number): Promise<void> {
    for (const [sessionId, location] of this.locations) {
      if (location.reconnectUntil !== undefined && location.reconnectUntil <= now) this.locations.delete(sessionId)
    }
  }
}

export interface Meeting {
  meetingId: string
  zoneId: string
  hostId: string
}

export interface MeetingStore {
  get(meetingId: string): Promise<Meeting | undefined>
  save(meeting: Meeting): Promise<void>
}

export class MemoryMeetings implements MeetingStore {
  private readonly meetings = new Map<string, Meeting>()

  async get(meetingId: string): Promise<Meeting | undefined> {
    return this.meetings.get(meetingId)
  }

  async save(meeting: Meeting): Promise<void> {
    this.meetings.set(meeting.meetingId, meeting)
  }
}

export interface Invitation {
  invitationId: string
  meetingId: string
  zoneId: string
  fromSessionId: string
  targetId: string
  expiresAt: number
}

export interface InvitationStore {
  issue(invitation: Omit<Invitation, 'invitationId'>): Promise<Invitation>
  isValid(id: string, targetId: string, meetingId: string, now: number): Promise<boolean>
  consume(id: string, targetId: string, meetingId: string, now: number): Promise<boolean>
  expire(now: number): Promise<void>
}

export class MemoryInvitations implements InvitationStore {
  private readonly invitations = new Map<string, Invitation>()

  async issue(input: Omit<Invitation, 'invitationId'>): Promise<Invitation> {
    const invitation = { ...input, invitationId: randomUUID() }
    this.invitations.set(invitation.invitationId, invitation)
    return invitation
  }

  async isValid(id: string, targetId: string, meetingId: string, now: number): Promise<boolean> {
    return this.matches(id, targetId, meetingId, now)
  }

  async consume(id: string, targetId: string, meetingId: string, now: number): Promise<boolean> {
    return this.matches(id, targetId, meetingId, now) && this.invitations.delete(id)
  }

  async expire(now: number): Promise<void> {
    for (const [id, invitation] of this.invitations) {
      if (invitation.expiresAt <= now) this.invitations.delete(id)
    }
  }

  private matches(id: string, targetId: string, meetingId: string, now: number): boolean {
    const invitation = this.invitations.get(id)
    return invitation !== undefined && invitation.targetId === targetId
      && invitation.meetingId === meetingId && invitation.expiresAt > now
  }
}
