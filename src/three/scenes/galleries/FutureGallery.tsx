import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { COMPANY } from '../../../content/history'
import { UI } from '../../../content/ui'
import { useExperience } from '../../../state/experience'
import { navigation } from '../../../state/navigation'
import { ROOM, frameOf } from '../../architecture/galleries'
import { Hotspot } from '../../components/Hotspot'
import { useMaterials } from '../../materials/MaterialsContext'
import { GalleryGroup, Label, MUTED, WallPanel } from './exhibits'
import { useGalleryRegistration, type BlockerSpec, type NearbySpec } from './galleryHooks'
import { RoadmapWall } from './RoadmapWall'

const FRAME = frameOf('future')
const CENTER_X = (FRAME.left + FRAME.right) / 2
const GATE_Z = -9.2
const NEARBY: NearbySpec[] = [
  { id: 'spot:future-finale', x: CENTER_X, z: GATE_Z, reach: 5.5 },
  { id: 'spot:future-vision', x: FRAME.left, z: -6.6, reach: 5.5 },
  { id: 'spot:future-roadmap', x: FRAME.right, z: -7.1, reach: 5.5 },
]
const BLOCKERS: BlockerSpec[] = [{ x: CENTER_X, z: GATE_Z, radius: 1.6 }]

function Gateway({ reducedMotion }: { reducedMotion: boolean }) {
  const library = useMaterials()
  const inner = useRef<Group>(null)
  useFrame((_, delta) => {
    if (inner.current) inner.current.rotation.z += delta * (reducedMotion ? 0.01 : 0.08)
  })
  return (
    <group>
      <mesh material={library.get('galleryWhite')} position={[0, 0.12, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.4, 0.24, 1.2]} />
      </mesh>
      <mesh material={library.get('softSilver')} position={[0, 2.95, 0]} castShadow>
        <torusGeometry args={[2.55, 0.11, 24, 160]} />
      </mesh>
      <mesh material={library.get('cyanEmission')} position={[0, 2.95, 0.02]}>
        <torusGeometry args={[2.4, 0.016, 8, 160]} />
      </mesh>
      <group ref={inner} position={[0, 2.95, 0]}>
        {Array.from({ length: 3 }, (_, ring) => (
          <mesh key={ring} material={library.get(ring === 1 ? 'blueEmission' : 'whiteEmission')}>
            <torusGeometry args={[0.8 + ring * 0.52, 0.008, 6, 128, Math.PI * (1.2 + ring * 0.25)]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export function FutureGallery() {
  const language = useExperience((state) => state.language)
  const reducedMotion = useExperience((state) => state.reducedMotion)
  useGalleryRegistration(FRAME, NEARBY, BLOCKERS)
  return (
    <GalleryGroup frame={FRAME}>
      <group position={[CENTER_X, 0, GATE_Z]}>
        <Gateway reducedMotion={reducedMotion} />
        <Hotspot id="spot:future-finale" position={[0, 2.9, 0.4]} size={[5.4, 5.6, 0.4]} onSelect={() => void navigation.goTo('future-finale')} />
      </group>
      <WallPanel
        position={[FRAME.left + 0.05, 3.5, -5.2]}
        rotationY={Math.PI / 2}
        width={4.2}
        height={2.9}
        eyebrow={UI.vision[language]}
        title={language === 'id' ? 'Ke mana Seleris melangkah' : 'Where Seleris is heading'}
        body={COMPANY.vision.value[language]}
        bodySize={0.11}
      />
      <Hotspot
        id="spot:future-vision"
        position={[FRAME.left + 0.25, 3.5, -7]}
        rotationY={Math.PI / 2}
        size={[8, 3.4, 0.2]}
        onSelect={() => void navigation.goTo('future-vision')}
      />
      <RoadmapWall x={FRAME.right - 0.05} z={-7.1} language={language} />
      <group position={[CENTER_X, ROOM.height - 0.25, -0.03]} rotation={[0, Math.PI, 0]}>
        <Label text="THE SELERIS EXPERIENCE" size={0.16} spacing={0.5} color={MUTED} position={[0, 0, 0]} />
      </group>
    </GalleryGroup>
  )
}
