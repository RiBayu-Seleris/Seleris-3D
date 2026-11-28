export type BuildingVariant = 'museum' | 'hq'

function detect(): BuildingVariant {
  try {
    return new URLSearchParams(window.location.search).has('museum') ? 'museum' : 'hq'
  } catch {
    return 'hq'
  }
}

export const BUILDING: BuildingVariant = detect()
export const IS_HQ = BUILDING === 'hq'
