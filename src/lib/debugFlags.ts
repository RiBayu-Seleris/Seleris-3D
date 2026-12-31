function hasFlag(name: string): boolean {
  try {
    return new URLSearchParams(window.location.search).has(name)
  } catch {
    return false
  }
}

export const PERF_OVERLAY = hasFlag('perf')
