import { useThree } from '@react-three/fiber'
import { Suspense, useEffect, type ComponentType } from 'react'
import type { GalleryId } from '../../../content/galleries'
import { useExperience } from '../../../state/experience'
import { BeginningGallery } from './BeginningGallery'
import { EcosystemGallery } from './EcosystemGallery'
import { FutureGallery } from './FutureGallery'
import { InnovationGallery } from './InnovationGallery'
import { MilestonesGallery } from './MilestonesGallery'
import { PeopleGallery } from './PeopleGallery'

const ROOMS: Readonly<Record<GalleryId, ComponentType>> = {
  beginning: BeginningGallery,
  innovation: InnovationGallery,
  milestones: MilestonesGallery,
  ecosystem: EcosystemGallery,
  people: PeopleGallery,
  future: FutureGallery,
}

function ShadowInvalidate() {
  const get = useThree((state) => state.get)
  useEffect(() => {
    get().gl.shadowMap.needsUpdate = true
    return () => {
      get().gl.shadowMap.needsUpdate = true
    }
  }, [get])
  return null
}

export function Galleries() {
  const active = useExperience((state) => state.activeGalleries)
  return (
    <>
      {active.map((id) => {
        const Room = ROOMS[id]
        return (
          <Suspense key={id} fallback={null}>
            <Room />
            <ShadowInvalidate />
          </Suspense>
        )
      })}
    </>
  )
}
