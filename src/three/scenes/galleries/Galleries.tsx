import { Suspense, type ComponentType } from 'react'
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

export function Galleries() {
  const active = useExperience((state) => state.activeGalleries)
  return (
    <>
      {active.map((id) => {
        const Room = ROOMS[id]
        return (
          <Suspense key={id} fallback={null}>
            <Room />
          </Suspense>
        )
      })}
    </>
  )
}
