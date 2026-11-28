import { Text } from '@react-three/drei'
import { UI } from '../../content/ui'
import { useExperience } from '../../state/experience'
import { BrandLogo } from '../components/BrandLogo'
import { ATRIUM, PORTAL, RING } from '../architecture/plan'
import { FONTS, SIGN_CHARACTERS } from '../fonts'
import { MONOLITH } from './builders'

export function MonolithSign() {
  const language = useExperience((state) => state.language)
  const face = MONOLITH.depth / 2 + 0.012
  return (
    <group position={[MONOLITH.position[0], 0.19, MONOLITH.position[2]]} rotation={[0, MONOLITH.rotationY, 0]}>
      <BrandLogo tone="dark" width={2.1} position={[0, 1.86, face]} />
      <Text
        font={FONTS.semibold}
        characters={SIGN_CHARACTERS}
        material-depthWrite={false}
        fontSize={0.3}
        letterSpacing={0.16}
        color="#1b2833"
        anchorX="center"
        anchorY="middle"
        position={[0, 1.12, face]}
      >
        THE SELERIS EXPERIENCE
      </Text>
      <Text
        font={FONTS.light}
        characters={SIGN_CHARACTERS}
        material-depthWrite={false}
        fontSize={0.12}
        letterSpacing={0.06}
        color="#5d6b78"
        anchorX="center"
        anchorY="middle"
        maxWidth={6.6}
        textAlign="center"
        position={[0, 0.76, face]}
      >
        {UI.tagline[language]}
      </Text>
    </group>
  )
}

export function ExteriorBranding() {
  const beamFront = RING.outerInradius + PORTAL.depth + 0.016
  return (
    <>
      <BrandLogo tone="dark" width={4} position={[0, (PORTAL.beamBottom + PORTAL.top) / 2, beamFront]} />
      <BrandLogo tone="light" width={6} position={[0, 12.6, ATRIUM.outerInradius + 0.36]} />
      <MonolithSign />
    </>
  )
}
