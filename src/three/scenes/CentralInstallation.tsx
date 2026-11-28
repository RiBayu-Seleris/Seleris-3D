import { useExperience } from '../../state/experience'
import { navigation } from '../../state/navigation'
import { INSTALLATION } from '../architecture/plan'
import { AIDataNetwork } from '../components/AIDataNetwork'
import { Hotspot } from '../components/Hotspot'

interface CentralInstallationProps {
  readonly density: number
  readonly pulses: number
  readonly center?: number
  readonly threadTop?: number
}

export function CentralInstallation({
  density,
  pulses,
  center = INSTALLATION.fieldCenter,
  threadTop = INSTALLATION.threadTop,
}: CentralInstallationProps) {
  const reducedMotion = useExperience((state) => state.reducedMotion)
  return (
    <group>
      <AIDataNetwork
        radius={INSTALLATION.fieldRadius}
        center={center}
        amplitude={INSTALLATION.amplitude}
        threadTop={threadTop}
        density={density}
        pulses={pulses}
        reducedMotion={reducedMotion}
      />
      <Hotspot
        id="installation"
        shape="cylinder"
        position={[0, center + 0.2, 0]}
        size={[INSTALLATION.fieldRadius * 2, 4.2, INSTALLATION.fieldRadius * 2]}
        onSelect={() => void navigation.goTo('atrium-canopy')}
      />
    </group>
  )
}
