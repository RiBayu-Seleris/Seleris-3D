import { ROADMAP } from '../../../content/roadmap'
import type { Lang } from '../../../content/types'
import { useExperience } from '../../../state/experience'
import { navigation } from '../../../state/navigation'
import { Hotspot } from '../../components/Hotspot'
import { FONTS } from '../../fonts'
import { useMaterials } from '../../materials/MaterialsContext'
import { INK, Label, MUTED, NAVY } from './exhibits'

const CARD_WIDTH = 1.38
const CARD_HEIGHT = 1.95
const SPACING = 1.58

export function RoadmapWall({ x, z, language }: { x: number; z: number; language: Lang }) {
  const library = useMaterials()
  const selected = useExperience((state) => state.selectedRoadmap)
  const select = (key: string) => {
    useExperience.getState().selectRoadmap(key)
    if (useExperience.getState().station !== 'future-roadmap') void navigation.goTo('future-roadmap')
  }
  return (
    <group position={[x, 0, z]} rotation={[0, -Math.PI / 2, 0]}>
      <Label
        text={(language === 'id' ? 'Roadmap inovasi' : 'Innovation roadmap').toUpperCase()}
        size={0.14}
        spacing={0.4}
        color={MUTED}
        position={[0, 4.95, 0.02]}
      />
      <mesh position={[0, 4.45, 0.015]}>
        <boxGeometry args={[(ROADMAP.length - 1) * SPACING, 0.022, 0.01]} />
        <meshBasicMaterial color="#4fd8ff" toneMapped={false} />
      </mesh>
      {ROADMAP.map((item, index) => {
        const offset = (index - (ROADMAP.length - 1) / 2) * SPACING
        const active = item.key === selected
        return (
          <group key={item.key} position={[offset, 0, 0.02]}>
            <mesh position={[0, 4.45, 0.01]} rotation={[Math.PI / 2, 0, 0]} material={library.get(active ? 'cyanEmission' : 'blueEmission')}>
              <cylinderGeometry args={[0.07, 0.07, 0.03, 20]} />
            </mesh>
            <mesh material={library.get(active ? 'cyanEmission' : 'softSilver')} position={[0, 3.1, -0.01]}>
              <boxGeometry args={[CARD_WIDTH + 0.06, CARD_HEIGHT + 0.06, 0.02]} />
            </mesh>
            <mesh material={library.get('paper')} position={[0, 3.1, 0.002]}>
              <planeGeometry args={[CARD_WIDTH, CARD_HEIGHT]} />
            </mesh>
            <Label
              text={`${item.year}${item.quarter ? ` · Q${item.quarter}` : ''}`}
              size={0.12}
              color={NAVY}
              font={FONTS.light}
              position={[0, 3.82, 0.006]}
            />
            <Label text={item.title[language]} size={0.085} color={INK} font={FONTS.semibold} position={[0, 3.45, 0.006]} anchorY="top" maxWidth={CARD_WIDTH - 0.18} />
            <Label
              text={item.subtitle[language]}
              size={0.062}
              color={MUTED}
              font={FONTS.regular}
              position={[0, 2.98, 0.006]}
              anchorY="top"
              maxWidth={CARD_WIDTH - 0.2}
              lineHeight={1.45}
            />
            <Hotspot id={`roadmap:${item.key}`} position={[0, 3.3, 0.15]} size={[CARD_WIDTH, CARD_HEIGHT + 0.7, 0.2]} onSelect={() => select(item.key)} />
          </group>
        )
      })}
    </group>
  )
}
