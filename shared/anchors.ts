export interface Anchor {
  readonly id: string
  readonly zoneId: string
  readonly x: number
  readonly z: number
  readonly yaw: number
}

export interface AnchorSet {
  readonly schemaVersion: 1
  readonly anchors: readonly Anchor[]
}
