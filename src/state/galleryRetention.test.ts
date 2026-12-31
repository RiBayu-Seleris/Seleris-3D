import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_ACTIVE_GALLERIES, useExperience } from './experience'

beforeEach(() => useExperience.setState({ activeGalleries: [] }))

describe('gallery retention (V1-06)', () => {
  it('keeps at most the configured number of galleries mounted', () => {
    const { activateGallery } = useExperience.getState()
    for (const id of ['beginning', 'innovation', 'milestones', 'ecosystem', 'people', 'future'] as const) activateGallery(id)
    const active = useExperience.getState().activeGalleries
    expect(active.length).toBe(MAX_ACTIVE_GALLERIES)
    expect(active).toEqual(['ecosystem', 'people', 'future'])
  })

  it('evicts the least recently used gallery, not the oldest mounted', () => {
    const { activateGallery } = useExperience.getState()
    activateGallery('beginning')
    activateGallery('innovation')
    activateGallery('milestones')
    activateGallery('beginning')
    activateGallery('people')
    expect(useExperience.getState().activeGalleries).toEqual(['beginning', 'milestones', 'people'])
  })

  it('does not publish a new array when the gallery is already mounted', () => {
    const { activateGallery } = useExperience.getState()
    activateGallery('future')
    const before = useExperience.getState().activeGalleries
    activateGallery('future')
    expect(useExperience.getState().activeGalleries).toBe(before)
  })
})
