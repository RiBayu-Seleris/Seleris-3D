import { Text } from '@react-three/drei'
import type { Vec3 } from '../../lib/math'
import { FONTS, SIGN_CHARACTERS } from '../fonts'

interface MuseumSignageProps {
  readonly position: Vec3
  readonly rotationY: number
  readonly number?: string
  readonly title: string
  readonly kicker?: string
  readonly tone?: 'dark' | 'light'
  readonly scale?: number
}

const TONES = {
  dark: { number: '#195279', title: '#1b2833', kicker: '#5d6b78' },
  light: { number: '#ffffff', title: '#ffffff', kicker: '#cfe3ee' },
} as const

export function MuseumSignage({ position, rotationY, number, title, kicker, tone = 'dark', scale = 1 }: MuseumSignageProps) {
  const palette = TONES[tone]
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {number ? (
        <Text
          font={FONTS.light}
          characters={SIGN_CHARACTERS}
      material-depthWrite={false}
          fontSize={0.6 * scale}
          letterSpacing={0.06}
          color={palette.number}
          anchorX="center"
          anchorY="bottom"
          position={[0, 0.2 * scale, 0]}
        >
          {number}
        </Text>
      ) : null}
      <Text
        font={FONTS.medium}
        characters={SIGN_CHARACTERS}
      material-depthWrite={false}
        fontSize={0.24 * scale}
        letterSpacing={0.26}
        color={palette.title}
        anchorX="center"
        anchorY="top"
        position={[0, 0.05 * scale, 0]}
      >
        {title.toUpperCase()}
      </Text>
      {kicker ? (
        <Text
          font={FONTS.regular}
          characters={SIGN_CHARACTERS}
      material-depthWrite={false}
          fontSize={0.12 * scale}
          letterSpacing={0.3}
          color={palette.kicker}
          anchorX="center"
          anchorY="top"
          position={[0, -0.32 * scale, 0]}
        >
          {kicker.toUpperCase()}
        </Text>
      ) : null}
    </group>
  )
}
