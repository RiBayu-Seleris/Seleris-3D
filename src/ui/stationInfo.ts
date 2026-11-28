import { galleryById, type Gallery } from '../content/galleries'
import { SPOT_COPY, type SpotCopy } from '../content/galleryContent'
import type { ContentStatus, Lang, Localized, SourceNote } from '../content/types'
import { HQ_STATION_COPY, STATION_COPY, UI } from '../content/ui'
import { IS_HQ } from '../lib/variant'
import type { StationCopy, StationId } from '../three/camera/SceneCameraConfig'
import { STATIONS } from '../three/camera/stations'

export interface StationNote {
  readonly text: string
  readonly status: ContentStatus
}

export interface StationInfo {
  readonly eyebrow: string
  readonly title: string
  readonly body?: string
  readonly paragraphs?: readonly string[]
  readonly notes?: readonly StationNote[]
  readonly source?: SourceNote
  readonly status?: ContentStatus
  readonly panel?: SpotCopy['panel']
  readonly gallery?: Gallery
  readonly portal?: boolean
}

type AtriumCopy = Exclude<StationCopy, 'gallery' | 'room'>

export function atriumCopy(key: AtriumCopy): { title: Localized; body: Localized } {
  return (IS_HQ ? HQ_STATION_COPY[key] : undefined) ?? STATION_COPY[key]
}

export function stationInfo(station: StationId, language: Lang): StationInfo {
  const config = STATIONS[station]
  if (config.copy === 'room' && config.galleryId) {
    const gallery = galleryById(config.galleryId)
    const copy = SPOT_COPY[station]
    return {
      eyebrow: copy?.eyebrow
        ? `${gallery.number} · ${copy.eyebrow[language]}`
        : `${UI.gallery[language]} ${gallery.number} · ${gallery.theme[language]}`,
      title: copy?.title[language] ?? gallery.title[language],
      body: copy?.body?.[language],
      paragraphs: copy?.paragraphs?.map((paragraph) => paragraph[language]),
      notes: copy?.notes?.map((note) => ({ text: note.text[language], status: note.status })),
      source: copy?.source,
      status: copy?.status,
      panel: copy?.panel,
      gallery,
    }
  }
  if (config.galleryId) {
    const gallery = galleryById(config.galleryId)
    return {
      eyebrow: `${UI.gallery[language]} ${gallery.number} · ${gallery.theme[language]}`,
      title: gallery.title[language],
      body: gallery.summary[language],
      gallery,
      portal: true,
    }
  }
  const copy = atriumCopy(config.copy as AtriumCopy)
  const floor = config.copy.startsWith('floor')
  const seat = config.copy === 'seat'
  return {
    eyebrow: floor ? UI.elevator[language] : config.zone === 'atrium' ? UI.atrium[language] : 'Seleris',
    title: copy.title[language],
    body: copy.body[language],
    panel: floor ? 'elevator' : seat ? 'seat' : undefined,
  }
}

export function stationTitle(station: StationId, language: Lang): string {
  const config = STATIONS[station]
  if (config.galleryId) {
    const gallery = galleryById(config.galleryId)
    const copy = config.copy === 'room' ? SPOT_COPY[station] : undefined
    const label = copy && config.spot !== 'entry' ? copy.title[language] : gallery.title[language]
    return `${gallery.number} · ${label}`
  }
  return atriumCopy(config.copy as AtriumCopy).title[language]
}
