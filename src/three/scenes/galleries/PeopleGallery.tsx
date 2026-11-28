import { LEADERSHIP, PHOTO_COLLECTIONS, TEAM_PHOTO, type Person } from '../../../content/people'
import { useExperience } from '../../../state/experience'
import { navigation } from '../../../state/navigation'
import { frameOf, ROOM } from '../../architecture/galleries'
import { Hotspot } from '../../components/Hotspot'
import { FONTS } from '../../fonts'
import { useMaterials } from '../../materials/MaterialsContext'
import { GalleryGroup, Label, MUTED, PhotoFrame } from './exhibits'
import { useGalleryRegistration, type NearbySpec } from './galleryHooks'

const FRAME = frameOf('people')
const BACK = -ROOM.depth + 0.14
const LEFT = LEADERSHIP.slice(0, 7)
const RIGHT = LEADERSHIP.slice(7)
const SPACING = 1.66
const NEARBY: NearbySpec[] = [
  { id: 'spot:people-leaders-left', x: FRAME.left, z: -7, reach: 5 },
  { id: 'spot:people-leaders-right', x: FRAME.right, z: -7, reach: 5 },
  { id: 'spot:people-moments', x: 0, z: BACK, reach: 6.5 },
]
const MOMENT_SLOTS: readonly { id: 'gathering' | 'collaboration'; x: number; width: number }[] = [
  { id: 'gathering', x: -5.75, width: 2.7 },
  { id: 'collaboration', x: 5.75, width: 2.7 },
]

function choosePerson(person: Person, side: 'left' | 'right') {
  const state = useExperience.getState()
  state.selectPerson(person.id)
  const station = side === 'left' ? 'people-leaders-left' : 'people-leaders-right'
  if (state.station !== station) void navigation.goTo(station)
}

function PortraitRow({ people, side }: { people: readonly Person[]; side: 'left' | 'right' }) {
  const selected = useExperience((state) => state.selectedPerson)
  const x = side === 'left' ? FRAME.left + 0.06 : FRAME.right - 0.06
  const rotation = side === 'left' ? Math.PI / 2 : -Math.PI / 2
  return (
    <group position={[x, 0, -7.1]} rotation={[0, rotation, 0]}>
      {people.map((person, index) => {
        const offset = (index - (people.length - 1) / 2) * SPACING
        return (
          <group key={person.id} position={[offset, 0, 0]}>
            <PhotoFrame
              url={person.photo}
              width={1.3}
              height={1.3}
              position={[0, 2.85, 0]}
              rotationY={0}
              hoverId={`person:${person.id}`}
              onSelect={() => choosePerson(person, side)}
              selected={selected === person.id}
            />
            <Label text={person.name} size={0.075} font={FONTS.semibold} position={[0, 1.98, 0.01]} maxWidth={1.55} />
            <Label text={person.position} size={0.055} color={MUTED} font={FONTS.regular} position={[0, 1.8, 0.01]} maxWidth={1.55} />
          </group>
        )
      })}
    </group>
  )
}

export function PeopleGallery() {
  const language = useExperience((state) => state.language)
  const library = useMaterials()
  useGalleryRegistration(FRAME, NEARBY, [])
  return (
    <GalleryGroup frame={FRAME}>
      <PortraitRow people={LEFT} side="left" />
      <PortraitRow people={RIGHT} side="right" />
      <group position={[0, 0, BACK]}>
        <Label
          text={(language === 'id' ? 'Kebersamaan & kolaborasi' : 'Togetherness & collaboration').toUpperCase()}
          size={0.12}
          spacing={0.4}
          color={MUTED}
          position={[0, 5.05, 0.02]}
        />
        <PhotoFrame
          url={TEAM_PHOTO.src}
          width={5.2}
          height={3.5}
          position={[0, 3.45, 0]}
          rotationY={0}
          hoverId="spot:people-moments"
          onSelect={() => void navigation.goTo('people-moments')}
        />
        <Label text={`${TEAM_PHOTO.title[language]} · ${TEAM_PHOTO.year}`.toUpperCase()} size={0.11} spacing={0.3} position={[0, 1.42, 0.02]} />
        <Label text={TEAM_PHOTO.caption[language]} size={0.075} color={MUTED} font={FONTS.regular} position={[0, 1.2, 0.02]} maxWidth={5} />
        {MOMENT_SLOTS.map((slot) => {
          const collection = PHOTO_COLLECTIONS.find((item) => item.id === slot.id)
          if (!collection) return null
          const title = slot.id === 'collaboration' ? `${collection.title[language]} & ${PHOTO_COLLECTIONS[3].title[language]}` : collection.title[language]
          return (
            <group key={slot.id} position={[slot.x, 3.45, 0]}>
              <mesh material={library.get('softSilver')} position={[0, 0, -0.02]}>
                <boxGeometry args={[slot.width + 0.1, 2.1, 0.04]} />
              </mesh>
              <mesh material={library.get('paper')} position={[0, 0, 0.002]}>
                <planeGeometry args={[slot.width, 2]} />
              </mesh>
              <mesh position={[0, 0, 0.004]}>
                <planeGeometry args={[slot.width - 0.24, 1.76]} />
                <meshBasicMaterial color="#e8eef3" toneMapped />
              </mesh>
              <Label text={title} size={0.11} font={FONTS.semibold} position={[0, 0.25, 0.01]} maxWidth={slot.width - 0.3} />
              <Label
                text={language === 'id' ? '[PLACEHOLDER] Foto menyusul' : '[PLACEHOLDER] Photos to come'}
                size={0.07}
                color={MUTED}
                font={FONTS.regular}
                position={[0, -0.1, 0.01]}
                maxWidth={slot.width - 0.4}
              />
            </group>
          )
        })}
        <Hotspot id="spot:people-moments" position={[0, 3.45, 0.25]} size={[14.6, 2.4, 0.2]} onSelect={() => void navigation.goTo('people-moments')} />
      </group>
    </GalleryGroup>
  )
}
