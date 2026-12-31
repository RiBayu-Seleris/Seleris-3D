import { Bloom, EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import type { QualitySettings } from '../../lib/quality'

export function Effects({ settings }: { settings: QualitySettings }) {
  return (
    <EffectComposer multisampling={settings.multisampling} enableNormalPass={false}>
      {settings.ambientOcclusion ? <N8AO halfRes aoRadius={1.3} intensity={1.6} distanceFalloff={0.8} quality="medium" /> : <></>}
      {settings.bloom ? (
        <Bloom
          mipmapBlur
          luminanceThreshold={1.35}
          luminanceSmoothing={0.15}
          intensity={settings.ambientOcclusion ? 0.6 : 0.55}
          radius={settings.ambientOcclusion ? 0.62 : 0.6}
        />
      ) : (
        <></>
      )}
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  )
}
