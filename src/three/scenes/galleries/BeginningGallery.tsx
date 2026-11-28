import { COMPANY, FOUNDER } from '../../../content/history'
import { UI } from '../../../content/ui'
import { useExperience } from '../../../state/experience'
import { navigation } from '../../../state/navigation'
import { frameOf, ROOM } from '../../architecture/galleries'
import { Hotspot } from '../../components/Hotspot'
import { FONTS } from '../../fonts'
import { useMaterials } from '../../materials/MaterialsContext'
import { GalleryGroup, Label, MUTED, NAVY, PhotoFrame, Vitrine, WallPanel } from './exhibits'
import { useGalleryRegistration, type BlockerSpec, type NearbySpec } from './galleryHooks'

const FRAME = frameOf('beginning')
const BACK = -ROOM.depth + 0.17
const NEARBY: NearbySpec[] = [
  { id: 'spot:beginning-founder', x: 2.8, z: BACK, reach: 7 },
  { id: 'spot:beginning-founded', x: FRAME.left, z: -6.8, reach: 5.5 },
  { id: 'spot:beginning-vision', x: FRAME.right, z: -6.8, reach: 5.5 },
]
const BLOCKERS: BlockerSpec[] = [
  { x: -1.6, z: -3.9, radius: 1.35 },
  { x: -1.6, z: -9.9, radius: 1.35 },
]

export function BeginningGallery() {
  const language = useExperience((state) => state.language)
  const library = useMaterials()
  useGalleryRegistration(FRAME, NEARBY, BLOCKERS)
  const founderLine = language === 'id' ? 'Didirikan' : 'Founded'
  return (
    <GalleryGroup frame={FRAME}>
      <PhotoFrame
        url="media/founder/rinaldi.webp"
        width={2.6}
        height={2.36}
        position={[2.8, 3.15, BACK]}
        rotationY={0}
        hoverId="spot:beginning-founder"
        onSelect={() => void navigation.goTo('beginning-founder')}
      />
      <Label text={FOUNDER.name.toUpperCase()} size={0.13} spacing={0.18} position={[2.8, 1.68, BACK + 0.02]} />
      <Label text={FOUNDER.role} size={0.085} color={MUTED} font={FONTS.regular} position={[2.8, 1.46, BACK + 0.02]} />

      <group position={[FRAME.left + 0.03, 0, -6.8]} rotation={[0, Math.PI / 2, 0]}>
        <Label text="2019" size={1.8} color={NAVY} font={FONTS.light} spacing={0.02} position={[0, 4.25, 0]} />
        <mesh material={library.get('cyanEmission')} position={[0, 3.18, 0]}>
          <boxGeometry args={[1.4, 0.022, 0.01]} />
        </mesh>
        <Label text={founderLine.toUpperCase()} size={0.15} spacing={0.42} color={MUTED} position={[0, 2.92, 0]} />
        <Label
          text={COMPANY.founding.value[language]}
          size={0.11}
          font={FONTS.regular}
          color="#3a4652"
          position={[0, 2.62, 0]}
          anchorY="top"
          maxWidth={5.2}
          lineHeight={1.55}
        />
        <Hotspot id="spot:beginning-founded" position={[0, 3.6, 0.1]} size={[5.6, 3.4, 0.2]} onSelect={() => void navigation.goTo('beginning-founded')} />
      </group>

      <WallPanel
        position={[FRAME.right - 0.04, 3.2, -4.9]}
        rotationY={-Math.PI / 2}
        width={3.2}
        height={2.7}
        eyebrow={UI.vision[language]}
        title="Seleris"
        body={COMPANY.vision.value[language]}
      />
      <WallPanel
        position={[FRAME.right - 0.04, 3.2, -8.7]}
        rotationY={-Math.PI / 2}
        width={3.2}
        height={2.7}
        eyebrow={UI.mission[language]}
        title="Seleris"
        body={COMPANY.mission.value[language]}
      />
      <Hotspot
        id="spot:beginning-vision"
        position={[FRAME.right - 0.2, 3.2, -6.8]}
        rotationY={-Math.PI / 2}
        size={[7.6, 3, 0.2]}
        onSelect={() => void navigation.goTo('beginning-vision')}
      />

      <Vitrine
        position={[-1.6, 0, -3.9]}
        rotationY={Math.PI / 2}
        lines={[
          language === 'id' ? 'Arsip awal Seleris' : 'Early Seleris archive',
          language === 'id' ? '[PLACEHOLDER] Menunggu dokumen asli dari pemilik.' : '[PLACEHOLDER] Awaiting original documents from the owner.',
        ]}
      />
      <Vitrine
        position={[-1.6, 0, -9.9]}
        rotationY={Math.PI / 2}
        lines={[
          language === 'id' ? 'Motivasi awal' : 'Original motivation',
          language === 'id' ? '[PLACEHOLDER] Menunggu narasi dari pemilik.' : '[PLACEHOLDER] Awaiting the owner’s narrative.',
        ]}
      />
    </GalleryGroup>
  )
}
