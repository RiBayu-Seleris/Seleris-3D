import { Text } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CircleGeometry, CylinderGeometry, DoubleSide, RingGeometry, type Group } from 'three'
import { GALLERIES } from '../../content/galleries'
import { COMPANY } from '../../content/history'
import type { Lang } from '../../content/types'
import { UI } from '../../content/ui'
import { damp } from '../../lib/math'
import type { QualitySettings } from '../../lib/quality'
import { useExperience } from '../../state/experience'
import { navigation } from '../../state/navigation'
import { GeometryBatch } from '../architecture/batch'
import { GALLERY_FRAMES, galleryToWorld } from '../architecture/galleries'
import { EYE_HEIGHT } from '../architecture/plan'
import { AutomaticDoor } from '../components/AutomaticDoor'
import { BatchMeshes } from '../components/BatchMeshes'
import { BrandLogo } from '../components/BrandLogo'
import { Hotspot } from '../components/Hotspot'
import { MuseumSignage } from '../components/MuseumSignage'
import { FONTS, SIGN_CHARACTERS } from '../fonts'
import { useMaterials } from '../materials/MaterialsContext'
import { buildSite } from '../scenes/builders'
import { CentralInstallation } from '../scenes/CentralInstallation'
import { EntranceDoors } from '../scenes/EntranceDoors'
import { MonolithSign } from '../scenes/ExteriorBranding'
import { Galleries } from '../scenes/galleries/Galleries'
import { ELEVATOR_SLOT, HQ_CROWN, SHAFT_TOP, buildHQ, shaftTheta } from './buildHQ'
import { elevatorDoors } from './elevatorState'
import type { SeatStationId } from '../camera/SceneCameraConfig'
import { Assistant } from './Assistant'
import { DIRECTORY, ELEVATOR, SEATS, WELCOME_WALL } from './layout'
import { ELEVATOR_DOOR_ANGLE, HQ, levelBase, levelOf } from './plan'
import { elevatorStation } from './stations'

const SMI_GREEN = '#2f9f4a'
const SMI_BLUE = '#1f3f93'
const INK = '#1b2833'
const MUTED = '#5d6b78'

const FLOOR_NAMES: Readonly<Record<Lang, readonly string[]>> = {
  id: ['Lantai 1', 'Lantai 2', 'Lantai 3'],
  en: ['Level 1', 'Level 2', 'Level 3'],
}

function SmiSign() {
  const ring = useMemo(() => new RingGeometry(1.0, 1.16, 128), [])
  const z = HQ.smiWallZ + 0.17
  const spacing = 2.22
  const letters = ['S', 'M', 'I'] as const
  return (
    <group position={[0, 0, z]}>
      {letters.map((letter, index) => {
        const x = (index - 1) * spacing
        return (
          <group key={letter} position={[x, 4.7, 0]}>
            <mesh geometry={ring} position={[0, 0, 0.004 + index * 0.002]}>
              <meshStandardMaterial
                color={SMI_GREEN}
                roughness={0.45}
                emissive={SMI_GREEN}
                emissiveIntensity={0.28}
                side={DoubleSide}
              />
            </mesh>
            <Text
              font={FONTS.semibold}
              characters="SMI"
              material-depthWrite={false}
              fontSize={1.32}
              color={SMI_BLUE}
              anchorX="center"
              anchorY="middle"
              position={[0, 0.02, 0.012]}
            >
              {letter}
            </Text>
          </group>
        )
      })}
      <Text
        font={FONTS.medium}
        characters={SIGN_CHARACTERS}
        material-depthWrite={false}
        fontSize={0.52}
        letterSpacing={0.32}
        color={SMI_BLUE}
        anchorX="center"
        anchorY="middle"
        position={[0, 3.06, 0.012]}
      >
        AI SOLUTION
      </Text>
      <Text
        font={FONTS.regular}
        characters={SIGN_CHARACTERS}
        material-depthWrite={false}
        fontSize={0.47}
        color={SMI_BLUE}
        anchorX="center"
        anchorY="middle"
        position={[0, 2.42, 0.012]}
      >
        {COMPANY.legalName}
      </Text>
    </group>
  )
}

function WelcomeWall({ language }: { language: Lang }) {
  const x = WELCOME_WALL.x1 + 0.012
  const z = (WELCOME_WALL.z0 + WELCOME_WALL.z1) / 2
  const since = language === 'id' ? `Sejak ${COMPANY.foundedYear.value}` : `Since ${COMPANY.foundedYear.value}`
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI / 2, 0]}>
      <BrandLogo tone="dark" width={3.4} position={[0, 4.35, 0]} />
      <Text
        font={FONTS.semibold}
        characters={SIGN_CHARACTERS}
        material-depthWrite={false}
        fontSize={0.44}
        letterSpacing={0.16}
        color={INK}
        anchorX="center"
        anchorY="middle"
        position={[0, 3.3, 0]}
      >
        THE SELERIS EXPERIENCE
      </Text>
      <Text
        font={FONTS.light}
        characters={SIGN_CHARACTERS}
        material-depthWrite={false}
        fontSize={0.22}
        letterSpacing={0.04}
        color={MUTED}
        anchorX="center"
        anchorY="middle"
        maxWidth={8.4}
        textAlign="center"
        position={[0, 2.72, 0]}
      >
        {UI.tagline[language]}
      </Text>
      <Text
        font={FONTS.medium}
        characters={SIGN_CHARACTERS}
        material-depthWrite={false}
        fontSize={0.16}
        letterSpacing={0.2}
        color={MUTED}
        anchorX="center"
        anchorY="middle"
        position={[0, 2.2, 0]}
      >
        {`${COMPANY.legalName.toUpperCase()}  ·  ${since.toUpperCase()}`}
      </Text>
    </group>
  )
}

function Directory({ language }: { language: Lang }) {
  const x = (DIRECTORY.x0 + DIRECTORY.x1) / 2
  const z = DIRECTORY.z1 + 0.012
  const rows = [
    { floor: 2, items: GALLERIES.slice(3).map((gallery) => `${gallery.number}  ${gallery.title[language]}`) },
    { floor: 1, items: GALLERIES.slice(0, 3).map((gallery) => `${gallery.number}  ${gallery.title[language]}`) },
    {
      floor: 0,
      items: [language === 'id' ? 'Lobi' : 'Lobby', language === 'id' ? 'Kanopi Neural' : 'The Neural Canopy'],
    },
  ]
  return (
    <group position={[x, 0, z]}>
      <Text
        font={FONTS.medium}
        characters={SIGN_CHARACTERS}
        material-depthWrite={false}
        fontSize={0.075}
        letterSpacing={0.28}
        color={MUTED}
        anchorX="left"
        anchorY="middle"
        position={[-0.56, 2.12, 0]}
      >
        {language === 'id' ? 'DIREKTORI GEDUNG' : 'BUILDING DIRECTORY'}
      </Text>
      {rows.map((row, index) => {
        const top = 1.86 - index * 0.5
        return (
          <group key={row.floor}>
            <Text
              font={FONTS.semibold}
              characters={SIGN_CHARACTERS}
              material-depthWrite={false}
              fontSize={0.085}
              color={INK}
              anchorX="left"
              anchorY="top"
              position={[-0.56, top, 0]}
            >
              {FLOOR_NAMES[language][row.floor]}
            </Text>
            <Text
              font={FONTS.regular}
              characters={SIGN_CHARACTERS}
              material-depthWrite={false}
              fontSize={0.068}
              lineHeight={1.45}
              color={MUTED}
              anchorX="left"
              anchorY="top"
              position={[-0.56, top - 0.13, 0]}
            >
              {row.items.join('\n')}
            </Text>
          </group>
        )
      })}
    </group>
  )
}

function GalleryDoors({ language }: { language: Lang }) {
  return (
    <>
      {GALLERY_FRAMES.map((frame) => {
        const gallery = GALLERIES[frame.index]
        const rotationY = -frame.angle
        return (
          <group key={frame.id}>
            <MuseumSignage
              position={galleryToWorld(frame, 0, HQ.doorHeight + 1.05, HQ.wallThickness + 0.02)}
              rotationY={rotationY}
              number={gallery.number}
              title={gallery.title[language]}
              scale={0.82}
            />
            <AutomaticDoor
              position={galleryToWorld(frame, 0, 0, HQ.wallThickness / 2)}
              rotationY={rotationY}
              width={HQ.doorWidth - 0.12}
              height={HQ.doorHeight - 0.06}
              leaf="frostedGlass"
              track={false}
              sensorRange={6.5}
            />
            <Hotspot
              id={`portal-${frame.id}`}
              position={galleryToWorld(frame, 0, HQ.doorHeight / 2, HQ.wallThickness + 0.35)}
              rotationY={rotationY}
              size={[HQ.doorWidth, HQ.doorHeight, 0.6]}
              onSelect={() => navigation.goToGallery(frame.id)}
            />
          </group>
        )
      })}
    </>
  )
}

const HALF_SLOT = ELEVATOR_SLOT / 2

function ElevatorCabin() {
  const library = useMaterials()
  const group = useRef<Group>(null)
  const leftLeaf = useRef<Group>(null)
  const rightLeaf = useRef<Group>(null)
  const openness = useRef(1)
  const geometries = useMemo(() => {
    const theta = shaftTheta()
    const door = Math.PI - ELEVATOR_DOOR_ANGLE
    const light = new CircleGeometry(0.95, 48)
    light.rotateX(Math.PI / 2)
    const leaf = (start: number) => new CylinderGeometry(1.3, 1.3, 2.58, 16, 1, true, start, HALF_SLOT + 0.02).translate(0, 1.43, 0)
    const band = (start: number) => new CylinderGeometry(1.295, 1.295, 0.12, 16, 1, true, start, HALF_SLOT + 0.02).translate(0, 1.32, 0)
    return {
      leftGlass: leaf(door - HALF_SLOT - 0.01),
      rightGlass: leaf(door - 0.01),
      leftBand: band(door - HALF_SLOT - 0.01),
      rightBand: band(door - 0.01),
      floor: new CylinderGeometry(1.4, 1.4, 0.14, 48).translate(0, 0.07, 0),
      roof: new CylinderGeometry(1.4, 1.4, 0.14, 48).translate(0, 2.84, 0),
      light: light.translate(0, 2.765, 0),
      glass: new CylinderGeometry(1.34, 1.34, 2.63, 48, 1, true, theta.start, theta.length).translate(0, 1.455, 0),
      rail: new CylinderGeometry(1.36, 1.36, 0.06, 48, 1, true, theta.start, theta.length).translate(0, 1.02, 0),
    }
  }, [])
  useEffect(
    () => () => {
      for (const geometry of Object.values(geometries)) geometry.dispose()
    },
    [geometries],
  )
  useFrame(({ camera }, delta) => {
    const cabin = group.current
    if (!cabin) return
    openness.current = damp(openness.current, elevatorDoors.target, 4.2, Math.min(delta, 0.1))
    if (leftLeaf.current) leftLeaf.current.rotation.y = -HALF_SLOT * openness.current
    if (rightLeaf.current) rightLeaf.current.rotation.y = HALF_SLOT * openness.current
    const inside = Math.hypot(camera.position.x - ELEVATOR.x, camera.position.z - ELEVATOR.z) < ELEVATOR.radius - 0.1
    if (inside) {
      cabin.position.y = Math.min(Math.max(camera.position.y - EYE_HEIGHT, 0), levelBase(2))
      return
    }
    cabin.position.y = damp(cabin.position.y, levelBase(levelOf(camera.position.y)), 2.4, Math.min(delta, 0.1))
  })
  return (
    <group ref={group} position={[ELEVATOR.x, 0, ELEVATOR.z]}>
      <mesh geometry={geometries.floor} material={library.get('premiumWhite')} />
      <mesh geometry={geometries.roof} material={library.get('premiumWhite')} />
      <mesh geometry={geometries.light} material={library.get('whiteEmission')} />
      <mesh geometry={geometries.glass} material={library.get('clearGlass')} />
      <mesh geometry={geometries.rail} material={library.get('softSilver')} />
      <group ref={leftLeaf}>
        <mesh geometry={geometries.leftGlass} material={library.get('clearGlass')} />
        <mesh geometry={geometries.leftBand} material={library.get('frostedGlass')} />
      </group>
      <group ref={rightLeaf}>
        <mesh geometry={geometries.rightGlass} material={library.get('clearGlass')} />
        <mesh geometry={geometries.rightBand} material={library.get('frostedGlass')} />
      </group>
    </group>
  )
}

function SeatHotspots() {
  return (
    <>
      {SEATS.map((seat) => (
        <Hotspot
          key={seat.id}
          id={seat.id}
          position={[seat.x, 0.45, seat.z]}
          rotationY={seat.alongX ? 0 : Math.PI / 2}
          size={[2.5, 0.9, 0.95]}
          onSelect={() => void navigation.goTo(seat.id as SeatStationId)}
        />
      ))}
    </>
  )
}

function ElevatorHotspot() {
  const camera = useThree((state) => state.camera)
  return (
    <Hotspot
      id="elevator"
      shape="cylinder"
      position={[ELEVATOR.x, SHAFT_TOP / 2, ELEVATOR.z]}
      size={[ELEVATOR.radius * 2 + 0.3, SHAFT_TOP, ELEVATOR.radius * 2 + 0.3]}
      onSelect={() => void navigation.goTo(elevatorStation(levelOf(camera.position.y)))}
    />
  )
}

function Branding() {
  const parapetY = (HQ.roof - 0.6 + HQ.parapetTop) / 2
  return (
    <>
      <BrandLogo tone="dark" width={6} position={[0, parapetY, HQ.front + 0.04]} />
      <BrandLogo tone="dark" width={4.6} position={[0, HQ.canopyY + 0.42 + 0.72, HQ.canopyFront - 0.45]} />
      <MonolithSign />
    </>
  )
}

export function HQScene({ settings }: { settings: QualitySettings }) {
  const language = useExperience((state) => state.language)
  const geometries = useMemo(() => {
    const batch = new GeometryBatch()
    buildSite(batch, { halfWidth: 52, back: -44, front: 74 })
    buildHQ(batch)
    return batch.build()
  }, [])
  return (
    <>
      <BatchMeshes geometries={geometries} shadows={settings.shadows} />
      <Branding />
      <EntranceDoors />
      <SmiSign />
      <WelcomeWall language={language} />
      <Directory language={language} />
      <GalleryDoors language={language} />
      <ElevatorCabin />
      <ElevatorHotspot />
      <SeatHotspots />
      <Assistant />
      <Galleries />
      <CentralInstallation
        density={settings.installationDensity}
        pulses={settings.pulses}
        center={HQ.canopyCenter}
        threadTop={HQ_CROWN - 0.35}
      />
    </>
  )
}
