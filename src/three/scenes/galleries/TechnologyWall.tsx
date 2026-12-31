import { TECHNOLOGIES } from '../../../content/technology'
import type { Lang } from '../../../content/types'
import { useExperience } from '../../../state/experience'
import { navigation } from '../../../state/navigation'
import { DigitalDisplay } from '../../components/DigitalDisplay'
import { Hotspot } from '../../components/Hotspot'
import { FONTS } from '../../fonts'
import { ImagePlane, Label } from './exhibits'

const COLUMN = 2.85
const ARROW_COLOR = '#4fd8ff'

function FlowArrow({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[-0.035, 0, 0]}>
        <planeGeometry args={[0.15, 0.018]} />
        <meshBasicMaterial color={ARROW_COLOR} toneMapped={false} />
      </mesh>
      <mesh position={[0.045, 0, 0]}>
        <circleGeometry args={[0.05, 3]} />
        <meshBasicMaterial color={ARROW_COLOR} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function TechnologyWall({ z, language }: { z: number; language: Lang }) {
  const selected = useExperience((state) => state.selectedTechnology)
  const select = (id: 'sci' | 'sdv' | 'sdr') => {
    useExperience.getState().selectTechnology(id)
    if (useExperience.getState().station !== 'innovation-technology') void navigation.goTo('innovation-technology')
  }
  return (
    <group position={[0, 0, z]}>
      <DigitalDisplay position={[0, 3.75, 0]} rotationY={0} width={8.6} height={3.3}>
        <Label
          text={(language === 'id' ? 'Dari video wajah ke prediksi risiko' : 'From facial video to risk prediction').toUpperCase()}
          size={0.075}
          color="#7fdcf5"
          spacing={0.32}
          position={[0, 1.42, 0.004]}
        />
        {TECHNOLOGIES.map((technology, index) => {
          const x = (index - 1) * COLUMN
          const active = technology.id === selected
          return (
            <group key={technology.id} position={[x, 0, 0.004]}>
              {active ? (
                <mesh position={[0, -0.06, -0.001]}>
                  <planeGeometry args={[2.55, 2.85]} />
                  <meshBasicMaterial color="#1b3d57" transparent opacity={0.55} depthWrite={false} />
                </mesh>
              ) : null}
              <ImagePlane url={technology.logo} width={1.25} height={0.6} position={[0, 0.98, 0.002]} />
              <Label text={technology.name} size={0.11} color="#ffffff" font={FONTS.semibold} position={[0, 0.5, 0.003]} maxWidth={2.4} />
              {technology.steps.map((step, stepIndex) => (
                <Label
                  key={step.title.en}
                  text={`${String(stepIndex + 1).padStart(2, '0')}   ${step.title[language]}`}
                  size={0.068}
                  color={active ? '#d9f3ff' : '#9fb6c6'}
                  font={FONTS.regular}
                  position={[-1.1, 0.2 - stepIndex * 0.24, 0.003]}
                  anchorX="left"
                  align="left"
                  maxWidth={2.25}
                />
              ))}
              <Hotspot id={`tech:${technology.id}`} position={[0, 0, 0.12]} size={[2.6, 2.9, 0.2]} onSelect={() => select(technology.id)} />
            </group>
          )
        })}
        {[-0.5, 0.5].map((side) => (
          <FlowArrow key={side} position={[side * COLUMN, 0.98, 0.004]} />
        ))}
      </DigitalDisplay>
    </group>
  )
}
