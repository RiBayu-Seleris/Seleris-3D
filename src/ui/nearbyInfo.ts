import { ASSISTANT_COPY } from '../content/assistant'
import { galleryById, type GalleryId } from '../content/galleries'
import { SPOT_COPY } from '../content/galleryContent'
import { LEADERSHIP, personById } from '../content/people'
import { productById } from '../content/products'
import { roadmapByKey } from '../content/roadmap'
import { TECHNOLOGIES } from '../content/technology'
import type { Lang } from '../content/types'
import { UI } from '../content/ui'
import { useExperience } from '../state/experience'
import { navigation } from '../state/navigation'
import type { StationId } from '../three/camera/SceneCameraConfig'
import { cameraDirector } from '../state/cameraBridge'
import { levelOf } from '../three/hq/plan'
import { elevatorStation } from '../three/hq/stations'
import { atriumCopy } from './stationInfo'

export interface NearbyChoice {
  readonly label: string
  readonly current: boolean
  readonly action: () => void
}

export interface NearbyInfo {
  readonly eyebrow: string
  readonly title: string
  readonly body?: string
  readonly actionLabel: string
  readonly action: () => void
  readonly choices?: readonly NearbyChoice[]
}

function visit(station: StationId) {
  void navigation.goTo(station)
}

export function nearbyInfo(id: string, language: Lang): NearbyInfo | null {
  if (id.startsWith('portal-')) {
    const gallery = galleryById(id.slice(7) as GalleryId)
    return {
      eyebrow: `${UI.gallery[language]} ${gallery.number}`,
      title: gallery.title[language],
      body: gallery.theme[language],
      actionLabel: UI.enterGallery[language],
      action: () => navigation.goToGallery(gallery.id),
    }
  }
  if (id === 'assistant') {
    return {
      eyebrow: ASSISTANT_COPY.name[language],
      title: ASSISTANT_COPY.greeting[language],
      actionLabel: UI.talk[language],
      action: () => navigation.openOverlay('assistant'),
    }
  }
  if (id.startsWith('seat-')) {
    return {
      eyebrow: UI.sofa[language],
      title: atriumCopy('seat').title[language],
      actionLabel: UI.sit[language],
      action: () => visit(id as StationId),
    }
  }
  if (id === 'elevator') {
    const level = levelOf(cameraDirector()?.elevation() ?? 0)
    return {
      eyebrow: UI.elevator[language],
      title: UI.chooseFloor[language],
      actionLabel: UI.view[language],
      action: () => visit(elevatorStation(level)),
      choices: [0, 1, 2].map((floor) => ({
        label: String(floor + 1),
        current: floor === level,
        action: () => visit(elevatorStation(floor)),
      })),
    }
  }
  if (id === 'welcome') {
    return {
      eyebrow: UI.nearby[language],
      title: atriumCopy('welcome').title[language],
      actionLabel: UI.view[language],
      action: () => visit('atrium-welcome'),
    }
  }
  if (id === 'installation') {
    return {
      eyebrow: UI.atrium[language],
      title: atriumCopy('canopy').title[language],
      actionLabel: UI.view[language],
      action: () => visit('atrium-canopy'),
    }
  }
  if (id === 'timeline' || id === 'map') {
    return {
      eyebrow: UI.nearby[language],
      title: atriumCopy(id).title[language],
      actionLabel: UI.open[language],
      action: () => navigation.openOverlay(id),
    }
  }
  if (id.startsWith('spot:')) {
    const station = id.slice(5) as StationId
    const copy = SPOT_COPY[station]
    if (!copy) return null
    return {
      eyebrow: copy.eyebrow?.[language] ?? UI.nearby[language],
      title: copy.title[language],
      actionLabel: UI.view[language],
      action: () => visit(station),
    }
  }
  if (id.startsWith('product:')) {
    const product = productById(id.slice(8))
    if (!product) return null
    return {
      eyebrow: UI.nearby[language],
      title: product.name,
      body: product.tagline[language],
      actionLabel: UI.view[language],
      action: () => {
        useExperience.getState().selectProduct(product.id)
        visit('ecosystem-products')
      },
    }
  }
  if (id.startsWith('person:')) {
    const person = personById(id.slice(7))
    if (!person) return null
    const left = LEADERSHIP.indexOf(person) < 7
    return {
      eyebrow: UI.nearby[language],
      title: person.name,
      body: person.position,
      actionLabel: UI.view[language],
      action: () => {
        useExperience.getState().selectPerson(person.id)
        visit(left ? 'people-leaders-left' : 'people-leaders-right')
      },
    }
  }
  if (id.startsWith('tech:')) {
    const technology = TECHNOLOGIES.find((item) => item.id === id.slice(5))
    if (!technology) return null
    return {
      eyebrow: language === 'id' ? 'Teknologi Seleris' : 'Seleris technology',
      title: technology.name,
      body: technology.steps[0]?.title[language],
      actionLabel: UI.view[language],
      action: () => {
        useExperience.getState().selectTechnology(technology.id)
        visit('innovation-technology')
      },
    }
  }
  if (id.startsWith('roadmap:')) {
    const item = roadmapByKey(id.slice(8))
    if (!item) return null
    return {
      eyebrow: `${UI.statusRoadmap[language]} · ${item.year}${item.quarter ? ` Q${item.quarter}` : ''}`,
      title: item.title[language],
      body: item.subtitle[language],
      actionLabel: UI.view[language],
      action: () => {
        useExperience.getState().selectRoadmap(item.key)
        visit('future-roadmap')
      },
    }
  }
  if (id.startsWith('year:')) {
    const raw = id.slice(5)
    const year = raw === 'undated' ? 'undated' : Number(raw)
    return {
      eyebrow: UI.journeyTimeline[language],
      title: year === 'undated' ? UI.undated[language] : String(year),
      actionLabel: UI.view[language],
      action: () => {
        useExperience.getState().selectYear(year)
        visit('milestones-wall')
      },
    }
  }
  return null
}
