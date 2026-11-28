import { SPOT_COPY } from '../../../content/galleryContent'
import { useExperience } from '../../../state/experience'
import { navigation } from '../../../state/navigation'
import { frameOf, ROOM } from '../../architecture/galleries'
import { DigitalDisplay } from '../../components/DigitalDisplay'
import { HolographicInstallation } from '../../components/HolographicInstallation'
import { Hotspot } from '../../components/Hotspot'
import { FONTS } from '../../fonts'
import { GalleryGroup, Label, MUTED } from './exhibits'
import { TechnologyWall } from './TechnologyWall'
import { useGalleryRegistration, type BlockerSpec, type NearbySpec } from './galleryHooks'

const FRAME = frameOf('innovation')
const CENTER_Z = -7.4
const NEARBY: NearbySpec[] = [
  { id: 'spot:innovation-installation', x: 0, z: CENTER_Z, reach: 5 },
  { id: 'spot:innovation-technology', x: 0, z: -ROOM.depth, reach: 6 },
  { id: 'spot:innovation-research', x: FRAME.left, z: CENTER_Z, reach: 6 },
  { id: 'spot:innovation-industry', x: FRAME.right, z: CENTER_Z, reach: 6 },
]
const BLOCKERS: BlockerSpec[] = [{ x: 0, z: CENTER_Z, radius: 2.1 }]

function ScreenText({ spot, language }: { spot: string; language: 'id' | 'en' }) {
  const copy = SPOT_COPY[spot]
  const paragraphs = copy.paragraphs ?? []
  return (
    <>
      <Label
        text={(copy.eyebrow?.[language] ?? '').toUpperCase()}
        size={0.08}
        color="#7fdcf5"
        spacing={0.32}
        position={[-2.35, 1.05, 0.004]}
        anchorX="left"
        align="left"
      />
      <Label
        text={copy.title[language]}
        size={0.22}
        color="#ffffff"
        font={FONTS.semibold}
        position={[-2.35, 0.82, 0.004]}
        anchorX="left"
        anchorY="top"
        align="left"
        maxWidth={4.7}
      />
      <Label
        text={paragraphs.map((paragraph) => paragraph[language]).join('\n\n')}
        size={0.092}
        color="#c9dbe6"
        font={FONTS.regular}
        position={[-2.35, 0.36, 0.004]}
        anchorX="left"
        anchorY="top"
        align="left"
        maxWidth={4.7}
        lineHeight={1.55}
      />
    </>
  )
}

export function InnovationGallery() {
  const language = useExperience((state) => state.language)
  const reducedMotion = useExperience((state) => state.reducedMotion)
  useGalleryRegistration(FRAME, NEARBY, BLOCKERS)
  return (
    <GalleryGroup frame={FRAME}>
      <group position={[0, 0, CENTER_Z]}>
        <HolographicInstallation reducedMotion={reducedMotion} />
        <Hotspot
          id="spot:innovation-installation"
          shape="cylinder"
          position={[0, 2.2, 0]}
          size={[3.4, 4.4, 3.4]}
          onSelect={() => void navigation.goTo('innovation-installation')}
        />
      </group>
      <group position={[0, 0.012, CENTER_Z + 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <Label
          text={SPOT_COPY['innovation-installation'].body?.[language] ?? ''}
          size={0.085}
          color="#9fdcf2"
          font={FONTS.regular}
          position={[0, 0, 0]}
          maxWidth={4.2}
        />
      </group>
      <DigitalDisplay position={[FRAME.left + 0.06, 3.15, CENTER_Z]} rotationY={Math.PI / 2} width={5.2} height={2.6}>
        <ScreenText spot="innovation-research" language={language} />
      </DigitalDisplay>
      <Hotspot
        id="spot:innovation-research"
        position={[FRAME.left + 0.3, 3.15, CENTER_Z]}
        rotationY={Math.PI / 2}
        size={[5.4, 2.8, 0.2]}
        onSelect={() => void navigation.goTo('innovation-research')}
      />
      <DigitalDisplay position={[FRAME.right - 0.06, 3.15, CENTER_Z]} rotationY={-Math.PI / 2} width={5.2} height={2.6}>
        <ScreenText spot="innovation-industry" language={language} />
      </DigitalDisplay>
      <Hotspot
        id="spot:innovation-industry"
        position={[FRAME.right - 0.3, 3.15, CENTER_Z]}
        rotationY={-Math.PI / 2}
        size={[5.4, 2.8, 0.2]}
        onSelect={() => void navigation.goTo('innovation-industry')}
      />
      <group position={[FRAME.right - 0.04, 1.45, CENTER_Z]} rotation={[0, -Math.PI / 2, 0]}>
        <Label
          text={SPOT_COPY['innovation-industry'].notes?.[0]?.text[language] ?? ''}
          size={0.075}
          color={MUTED}
          font={FONTS.regular}
          position={[0, 0, 0]}
          maxWidth={5}
        />
      </group>
      <TechnologyWall z={-ROOM.depth + 0.22} language={language} />
    </GalleryGroup>
  )
}
