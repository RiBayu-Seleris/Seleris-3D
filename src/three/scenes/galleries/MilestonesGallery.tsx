import { useMemo } from 'react'
import { entriesForYear, MILESTONES, type Milestone } from '../../../content/milestones'
import type { Lang } from '../../../content/types'
import { UI } from '../../../content/ui'
import { useExperience } from '../../../state/experience'
import { navigation } from '../../../state/navigation'
import { frameOf, ROOM } from '../../architecture/galleries'
import { DigitalDisplay } from '../../components/DigitalDisplay'
import { Hotspot } from '../../components/Hotspot'
import { FONTS } from '../../fonts'
import { useMaterials } from '../../materials/MaterialsContext'
import { GalleryGroup, INK, Label, MUTED, PhotoFrame } from './exhibits'
import { useGalleryRegistration, type NearbySpec } from './galleryHooks'

const FRAME = frameOf('milestones')
const BACK = -ROOM.depth + 0.14
const YEARS: readonly (number | 'undated')[] = [2019, 2024, 2025, 2026, 2027, 2028, 'undated']
const CERTIFICATE_IMAGES: Readonly<Record<string, string>> = {
  'iso-27001': 'media/certificates/cert1.webp',
  'award-dsc-ui': 'media/certificates/dscui.webp',
  'iso-9001': 'media/certificates/cert2.webp',
  'pse-registration': 'media/certificates/cert4.webp',
  'iso-20000': 'media/certificates/cert3.webp',
  'iso-13485': 'media/certificates/cert5.webp',
}
const LEFT_CERTIFICATES = ['iso-27001', 'award-dsc-ui', 'iso-9001']
const RIGHT_CERTIFICATES = ['pse-registration', 'iso-20000', 'iso-13485']
const NEARBY: NearbySpec[] = [
  { id: 'spot:milestones-wall', x: 0, z: BACK, reach: 8 },
  { id: 'spot:milestones-certificates-left', x: FRAME.left, z: -7, reach: 5.5 },
  { id: 'spot:milestones-certificates-right', x: FRAME.right, z: -7, reach: 5.5 },
]

const STATUS_TEXT: Record<Milestone['status'], keyof typeof UI> = {
  verified: 'statusVerified',
  'needs-confirmation': 'statusNeedsConfirmation',
  placeholder: 'statusPlaceholder',
  roadmap: 'statusRoadmap',
}

function YearDisplay({ year, language }: { year: number | 'undated'; language: Lang }) {
  const entries = entriesForYear(year)
  const step = entries.length > 4 ? 0.34 : 0.44
  return (
    <>
      <Label
        text={year === 'undated' ? '—' : String(year)}
        size={0.66}
        color="#ffffff"
        font={FONTS.light}
        position={[-2.85, 0.2, 0.004]}
      />
      <Label
        text={(year === 'undated' ? UI.undated[language] : UI.journeyTimeline[language]).toUpperCase()}
        size={0.075}
        color="#7fdcf5"
        spacing={0.3}
        position={[-2.85, -0.42, 0.004]}
      />
      {entries.slice(0, 6).map((entry, index) => (
        <group key={entry.id} position={[-1.45, 1.05 - index * step, 0.004]}>
          <Label
            text={entry.title[language]}
            size={0.13}
            color="#ffffff"
            font={FONTS.semibold}
            position={[0, 0, 0]}
            anchorX="left"
            align="left"
            maxWidth={5.4}
          />
          <Label
            text={`${UI[STATUS_TEXT[entry.status]][language]}${entry.period ? ` · ${entry.period}` : ''}`.toUpperCase()}
            size={0.062}
            color={entry.status === 'verified' ? '#7fe6b5' : entry.status === 'roadmap' ? '#8cc4ff' : '#ffd38a'}
            spacing={0.16}
            position={[0, -0.15, 0]}
            anchorX="left"
            align="left"
          />
        </group>
      ))}
    </>
  )
}

function YearMarker({ year, x, selected, language }: { year: number | 'undated'; x: number; selected: boolean; language: Lang }) {
  const library = useMaterials()
  const select = () => {
    useExperience.getState().selectYear(year)
    const state = useExperience.getState()
    if (state.station !== 'milestones-wall') void navigation.goTo('milestones-wall')
  }
  return (
    <group position={[x, 0, 0]}>
      <mesh
        material={library.get(selected ? 'cyanEmission' : year === 'undated' ? 'whiteEmission' : 'blueEmission')}
        position={[0, 2.05, 0.03]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={selected ? 1.6 : 1}
      >
        <cylinderGeometry args={[0.09, 0.09, 0.04, 24]} />
      </mesh>
      <Label
        text={year === 'undated' ? UI.undated[language].toUpperCase() : String(year)}
        size={year === 'undated' ? 0.1 : 0.22}
        color={selected ? '#0f6f8a' : INK}
        font={selected ? FONTS.semibold : FONTS.medium}
        spacing={year === 'undated' ? 0.16 : 0.04}
        position={[0, 1.66, 0.02]}
      />
      <Hotspot id={`year:${year}`} position={[0, 1.9, 0.2]} size={[1.7, 1.2, 0.3]} onSelect={select} />
    </group>
  )
}

function CertificateWall({ ids, side, language }: { ids: readonly string[]; side: 'left' | 'right'; language: Lang }) {
  const x = side === 'left' ? FRAME.left + 0.05 : FRAME.right - 0.05
  const rotation = side === 'left' ? Math.PI / 2 : -Math.PI / 2
  const station = side === 'left' ? 'milestones-certificates-left' : 'milestones-certificates-right'
  const milestones = useMemo(() => ids.map((id) => MILESTONES.find((item) => item.id === id)).filter(Boolean) as Milestone[], [ids])
  return (
    <group position={[x, 0, -7]} rotation={[0, rotation, 0]}>
      <Label
        text={(language === 'id' ? 'Sertifikasi & penghargaan' : 'Certifications & awards').toUpperCase()}
        size={0.1}
        spacing={0.36}
        color={MUTED}
        position={[0, 4.55, 0]}
      />
      {milestones.map((milestone, index) => {
        const offset = (index - 1) * 2.8 * (side === 'left' ? 1 : 1)
        return (
          <group key={milestone.id} position={[offset, 0, 0]}>
            <PhotoFrame
              url={CERTIFICATE_IMAGES[milestone.id]}
              width={1.55}
              height={1.55}
              position={[0, 3.1, 0]}
              rotationY={0}
              fit="contain"
              hoverId={`spot:${station}`}
              onSelect={() => void navigation.goTo(station)}
            />
            <Label text={milestone.title[language]} size={0.1} font={FONTS.semibold} position={[0, 2.08, 0.01]} maxWidth={2.5} />
            {milestone.reference ? (
              <Label text={milestone.reference} size={0.06} color={MUTED} font={FONTS.regular} position={[0, 1.84, 0.01]} maxWidth={2.5} />
            ) : null}
          </group>
        )
      })}
    </group>
  )
}

export function MilestonesGallery() {
  const language = useExperience((state) => state.language)
  const selectedYear = useExperience((state) => state.selectedYear) ?? 2019
  useGalleryRegistration(FRAME, NEARBY, [])
  return (
    <GalleryGroup frame={FRAME}>
      <group position={[0, 0, BACK]}>
        <DigitalDisplay position={[0, Math.min(4.45, ROOM.height - 1.6), 0]} rotationY={0} width={8.6} height={2.9}>
          <YearDisplay year={selectedYear} language={language} />
        </DigitalDisplay>
        <mesh position={[0, 2.05, 0.01]}>
          <boxGeometry args={[13.2, 0.025, 0.02]} />
          <meshBasicMaterial color="#4fd8ff" toneMapped={false} />
        </mesh>
        {YEARS.map((year, index) => (
          <YearMarker key={String(year)} year={year} x={-6.5 + (index * 13) / (YEARS.length - 1)} selected={year === selectedYear} language={language} />
        ))}
      </group>
      <CertificateWall ids={LEFT_CERTIFICATES} side="left" language={language} />
      <CertificateWall ids={RIGHT_CERTIFICATES} side="right" language={language} />
    </GalleryGroup>
  )
}
