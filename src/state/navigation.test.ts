import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { GALLERIES } from '../content/galleries'
import { STATIONS, galleryEntry } from '../three/camera/stations'
import type { StationId } from '../three/camera/SceneCameraConfig'
import { registerDirector, type DirectorHandle } from './cameraBridge'
import { useExperience } from './experience'
import { navigation } from './navigation'

interface FakeDirector extends DirectorHandle {
  traveling: boolean
  locked: boolean
  skip: Mock<() => void>
}

function fakeDirector(): FakeDirector {
  return {
    traveling: false,
    walking: false,
    locked: false,
    travelTo: vi.fn(async () => true),
    place: vi.fn(),
    skip: vi.fn<() => void>(),
    cancel: vi.fn(),
    groundPosition: () => [0, 0],
    elevation: () => 0,
    startWalk: vi.fn(),
  }
}

let director: FakeDirector
const initial = useExperience.getState()

beforeEach(() => {
  director = fakeDirector()
  registerDirector(director)
  useExperience.setState(
    { ...initial, phase: 'atrium', mode: 'free', station: 'atrium-arrival', history: [], destination: null, reducedMotion: false },
    true,
  )
})

async function visit(...stations: StationId[]) {
  for (const station of stations) await navigation.goTo(station)
}

describe('gallery entry (V1-01)', () => {
  it('resolves to an existing station for every gallery', () => {
    for (const gallery of GALLERIES) expect(STATIONS[galleryEntry(gallery.id)], gallery.id).toBeDefined()
  })

  it('travels into the milestones gallery', async () => {
    navigation.goToGallery('milestones')
    await vi.waitFor(() => expect(useExperience.getState().station).toBe('milestones-wall'))
  })
})

describe('back history (V1-02)', () => {
  it('walks back through history instead of bouncing between two stations', async () => {
    await visit('atrium-welcome', 'atrium-timeline', 'atrium-map')
    expect(useExperience.getState().history).toEqual(['atrium-arrival', 'atrium-welcome', 'atrium-timeline'])
    navigation.previous()
    await vi.waitFor(() => expect(useExperience.getState().station).toBe('atrium-timeline'))
    navigation.previous()
    await vi.waitFor(() => expect(useExperience.getState().station).toBe('atrium-welcome'))
    navigation.previous()
    await vi.waitFor(() => expect(useExperience.getState().station).toBe('atrium-arrival'))
    expect(useExperience.getState().history).toEqual([])
  })

  it('keeps history when navigation is blocked', async () => {
    await visit('atrium-welcome')
    director.locked = true
    navigation.previous()
    expect(useExperience.getState().history).toEqual(['atrium-arrival'])
    expect(director.travelTo).toHaveBeenCalledTimes(1)
  })
})

describe('lift lock (V1-03)', () => {
  it('ignores skip while the lift is riding', async () => {
    director.traveling = true
    director.locked = true
    await navigation.skipTransition()
    expect(director.skip).not.toHaveBeenCalled()
  })

  it('still skips ordinary travel', async () => {
    useExperience.setState({ phase: 'intro' })
    director.traveling = true
    await navigation.skipTransition()
    expect(director.skip).toHaveBeenCalledTimes(1)
  })

  it('refuses new destinations while locked', async () => {
    director.locked = true
    await navigation.goTo('atrium-welcome')
    expect(director.travelTo).not.toHaveBeenCalled()
  })
})
