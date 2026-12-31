import { create } from 'zustand'
import { SnapshotBuffer, type PeerSample } from './interpolation'

export interface PeerEntry {
  readonly id: string
  readonly name: string
  readonly buffer: SnapshotBuffer
}

const entries = new Map<string, PeerEntry>()

interface PeerDirectory {
  ids: readonly string[]
}

export const usePeerDirectory = create<PeerDirectory>()(() => ({ ids: [] }))

function publish(): void {
  usePeerDirectory.setState({ ids: [...entries.keys()] })
}

export function peerEntry(id: string): PeerEntry | undefined {
  return entries.get(id)
}

export function upsertPeer(id: string, name: string, sample: PeerSample): void {
  let entry = entries.get(id)
  if (!entry) {
    entry = { id, name, buffer: new SnapshotBuffer() }
    entries.set(id, entry)
    publish()
  }
  entry.buffer.push(sample)
}

export function removePeer(id: string): void {
  if (entries.delete(id)) publish()
}

export function clearPeers(): void {
  if (entries.size === 0) return
  entries.clear()
  publish()
}
