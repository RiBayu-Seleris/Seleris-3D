import { Text } from '@react-three/drei'
import { useMemo } from 'react'
import { GALLERIES } from '../../content/galleries'
import { MILESTONES, timelineYears, type MilestoneKind } from '../../content/milestones'
import type { Lang, Localized } from '../../content/types'
import { UI } from '../../content/ui'
import { useExperience } from '../../state/experience'
import { navigation } from '../../state/navigation'
import { sidePoint } from '../architecture/batch'
import { ATRIUM, GALLERY_SIDES, SIDE_ROLES, sideAngle } from '../architecture/plan'
import { BrandLogo } from '../components/BrandLogo'
import { DigitalDisplay } from '../components/DigitalDisplay'
import { ExhibitionFrame } from '../components/ExhibitionFrame'
import { Hotspot } from '../components/Hotspot'
import { useMaterials } from '../materials/MaterialsContext'
import { FONTS, SIGN_CHARACTERS } from '../fonts'
import type { StationId } from '../camera/SceneCameraConfig'

const INK = '#1b2833'
const MUTED = '#5d6b78'
const NAVY = '#195279'

const KIND_LABEL: Record<MilestoneKind, Localized> = {
  founding: { id: 'Berdiri', en: 'Founded' },
  certification: { id: 'Sertifikasi', en: 'Certification' },
  award: { id: 'Penghargaan', en: 'Award' },
  registration: { id: 'Registrasi', en: 'Registration' },
  product: { id: 'Produk', en: 'Product' },
  partnership: { id: 'Kemitraan', en: 'Partnership' },
  event: { id: 'Peristiwa', en: 'Event' },
  roadmap: { id: 'Peta jalan', en: 'Roadmap' },
}

function sideOf(role: (typeof SIDE_ROLES)[number]): number {
  return SIDE_ROLES.indexOf(role)
}

function selectStation(station: StationId, overlay?: 'map' | 'timeline') {
  const state = useExperience.getState()
  if (overlay && state.station === station && !state.destination) {
    navigation.openOverlay(overlay)
    return
  }
  void navigation.goTo(station)
}

function Label({
  text,
  size,
  color,
  font = FONTS.medium,
  spacing = 0.2,
  position,
  anchorY = 'middle',
  maxWidth,
}: {
  text: string
  size: number
  color: string
  font?: string
  spacing?: number
  position: [number, number, number]
  anchorY?: 'top' | 'middle' | 'bottom'
  maxWidth?: number
}) {
  return (
    <Text
      font={font}
      characters={SIGN_CHARACTERS}
      material-depthWrite={false}
      fontSize={size}
      letterSpacing={spacing}
      color={color}
      anchorX="center"
      anchorY={anchorY}
      position={position}
      maxWidth={maxWidth}
      textAlign="center"
    >
      {text}
    </Text>
  )
}

function WelcomeWall({ language }: { language: Lang }) {
  const angle = sideAngle(sideOf('welcome'))
  return (
    <group>
      <DigitalDisplay position={sidePoint(angle, ATRIUM.inradius - 0.06, 0, 4.7)} rotationY={-angle} width={6.6} height={3.4}>
        <BrandLogo tone="light" width={2.1} position={[0, 0.98, 0.002]} />
        <Label
          text={(language === 'id' ? 'Selamat datang di' : 'Welcome to').toUpperCase()}
          size={0.14}
          color="#9fdcf2"
          spacing={0.42}
          position={[0, 0.3, 0.004]}
        />
        <Label text="THE SELERIS EXPERIENCE" size={0.36} color="#ffffff" font={FONTS.semibold} spacing={0.1} position={[0, -0.08, 0.004]} />
        <Label
          text={UI.tagline[language]}
          size={0.14}
          color="#c7dce8"
          font={FONTS.light}
          spacing={0.04}
          position={[0, -0.52, 0.004]}
          maxWidth={5.6}
        />
        <mesh position={[0, -0.9, 0.004]}>
          <planeGeometry args={[1.1, 0.012]} />
          <meshBasicMaterial color="#7fe6ff" toneMapped={false} />
        </mesh>
      </DigitalDisplay>
      <Hotspot
        id="welcome"
        position={sidePoint(angle, ATRIUM.inradius - 0.3, 0, 4.7)}
        rotationY={-angle}
        size={[6.8, 3.6, 0.5]}
        onSelect={() => selectStation('atrium-welcome')}
      />
    </group>
  )
}

function TimelineWall({ language }: { language: Lang }) {
  const library = useMaterials()
  const angle = sideAngle(sideOf('timeline'))
  const years = useMemo(() => timelineYears(), [])
  const span = 6.2
  const face = ATRIUM.inradius - 0.03
  return (
    <group>
      <group position={sidePoint(angle, face, 0, 0)} rotation={[0, -angle, 0]}>
        <Label text={UI.journeyTimeline[language].toUpperCase()} size={0.24} color={INK} spacing={0.26} position={[0, 6.3, 0.02]} />
        {years.map((year, index) => {
          const along = years.length > 1 ? -span / 2 + (index * span) / (years.length - 1) : 0
          const entries = MILESTONES.filter((milestone) => milestone.year === year && milestone.status !== 'placeholder')
          const kinds = [...new Set(entries.map((entry) => entry.kind))]
          const verified = entries.some((entry) => entry.status === 'verified')
          const roadmapOnly = entries.every((entry) => entry.status === 'roadmap')
          const material = verified ? 'cyanEmission' : roadmapOnly ? 'blueEmission' : 'whiteEmission'
          return (
            <group key={year} position={[along, 0, 0]}>
              <Label text={String(year)} size={0.27} color={roadmapOnly ? NAVY : INK} position={[0, 4.62, 0.02]} anchorY="bottom" spacing={0.06} />
              <mesh position={[0, 4.4, 0.03]} rotation={[Math.PI / 2, 0, 0]} material={library.get(material)}>
                <cylinderGeometry args={[0.075, 0.075, 0.04, 24]} />
              </mesh>
              <Label
                text={kinds
                  .map((kind) => KIND_LABEL[kind][language])
                  .join(' · ')
                  .toUpperCase()}
                size={0.085}
                color={MUTED}
                spacing={0.22}
                position={[0, 4.17, 0.02]}
                anchorY="top"
                maxWidth={1.15}
              />
            </group>
          )
        })}
        <Label
          text={UI.clickToOpen[language].toUpperCase()}
          size={0.09}
          color={MUTED}
          font={FONTS.regular}
          spacing={0.3}
          position={[0, 3.3, 0.02]}
        />
      </group>
      <Hotspot
        id="timeline"
        position={sidePoint(angle, ATRIUM.inradius - 0.3, 0, 4.8)}
        rotationY={-angle}
        size={[7, 3.6, 0.5]}
        onSelect={() => selectStation('atrium-timeline', 'timeline')}
      />
    </group>
  )
}

function MapWall({ language }: { language: Lang }) {
  const angle = sideAngle(sideOf('map'))
  const panel = 3.3
  const scale = panel / 84
  return (
    <group>
      <group position={sidePoint(angle, ATRIUM.inradius - 0.03, 0, 0)} rotation={[0, -angle, 0]}>
        <Label text={UI.museumMap[language].toUpperCase()} size={0.24} color={INK} spacing={0.26} position={[0, 6.4, 0.02]} />
        <Label
          text={UI.clickToOpen[language].toUpperCase()}
          size={0.09}
          color={MUTED}
          font={FONTS.regular}
          spacing={0.3}
          position={[0, 2.55, 0.02]}
        />
      </group>
      <ExhibitionFrame
        position={sidePoint(angle, ATRIUM.inradius - 0.045, 0, 4.45)}
        rotationY={-angle}
        width={panel}
        height={panel}
        panel="planDiagram"
      >
        {GALLERIES.map((gallery, index) => {
          const galleryAngle = sideAngle(GALLERY_SIDES[index])
          const distance = 24.5 * scale
          return (
            <Label
              key={gallery.id}
              text={gallery.number}
              size={0.17}
              color={NAVY}
              font={FONTS.semibold}
              spacing={0.04}
              position={[Math.sin(galleryAngle) * distance, Math.cos(galleryAngle) * distance, 0.003]}
            />
          )
        })}
        <Label
          text={UI.entranceLabel[language].toUpperCase()}
          size={0.07}
          color={MUTED}
          spacing={0.26}
          position={[0, -1.52, 0.003]}
        />
      </ExhibitionFrame>
      <Hotspot
        id="map"
        position={sidePoint(angle, ATRIUM.inradius - 0.3, 0, 4.5)}
        rotationY={-angle}
        size={[3.8, 4.4, 0.5]}
        onSelect={() => selectStation('atrium-map', 'map')}
      />
    </group>
  )
}

function Plaques({ language }: { language: Lang }) {
  const founded = sideAngle(sideOf('plaque-founded'))
  const brand = sideAngle(sideOf('plaque-brand'))
  const face = ATRIUM.inradius - 0.066
  return (
    <>
      <group position={sidePoint(founded, face, 0, 1.6)} rotation={[0, -founded, 0]}>
        <Label text="PT SELERIS MEDITEKNO INTERNASIONAL" size={0.072} color={INK} spacing={0.2} position={[0, 0.08, 0]} />
        <Label
          text={`${UI.founded[language]} 2019`.toUpperCase()}
          size={0.06}
          color={MUTED}
          font={FONTS.regular}
          spacing={0.34}
          position={[0, -0.1, 0]}
        />
      </group>
      <group position={sidePoint(brand, face, 0, 1.6)} rotation={[0, -brand, 0]}>
        <Label text="RISK REIMAGINED" size={0.1} color={INK} spacing={0.42} position={[0, 0.06, 0]} />
        <Label text="SELERIS" size={0.06} color={MUTED} font={FONTS.regular} spacing={0.5} position={[0, -0.12, 0]} />
      </group>
    </>
  )
}

export function AtriumFeatures() {
  const language = useExperience((state) => state.language)
  return (
    <>
      <WelcomeWall language={language} />
      <TimelineWall language={language} />
      <MapWall language={language} />
      <Plaques language={language} />
    </>
  )
}
