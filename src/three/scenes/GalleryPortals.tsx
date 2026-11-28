import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { MeshBasicMaterial } from 'three'
import { GALLERIES, type Gallery } from '../../content/galleries'
import { damp } from '../../lib/math'
import { useExperience } from '../../state/experience'
import { navigation } from '../../state/navigation'
import { sidePoint } from '../architecture/batch'
import { ATRIUM, GALLERY_SIDES, sideAngle } from '../architecture/plan'
import { AutomaticDoor } from '../components/AutomaticDoor'
import { Hotspot } from '../components/Hotspot'
import { MuseumSignage } from '../components/MuseumSignage'

function GalleryPortal({ gallery, side }: { gallery: Gallery; side: number }) {
  const language = useExperience((state) => state.language)
  const glow = useRef<MeshBasicMaterial>(null)
  const angle = sideAngle(side)
  const rotationY = -angle
  const hoverId = `portal-${gallery.id}`
  useFrame((_, delta) => {
    if (!glow.current) return
    const hovered = useExperience.getState().hovered === hoverId
    glow.current.opacity = damp(glow.current.opacity, hovered ? 0.2 : 0, 6, Math.min(delta, 0.1))
  })
  return (
    <group>
      <MuseumSignage
        position={sidePoint(angle, ATRIUM.inradius - 0.02, 0, 7.6)}
        rotationY={rotationY}
        number={gallery.number}
        title={gallery.title[language]}
      />
      <AutomaticDoor
        position={sidePoint(angle, ATRIUM.inradius + 0.45, 0, 0)}
        rotationY={rotationY}
        width={ATRIUM.portalWidth - 0.12}
        height={ATRIUM.portalHeight - 0.06}
        leaf="frostedGlass"
        locked={gallery.status !== 'open'}
        track={false}
      />
      <mesh position={sidePoint(angle, ATRIUM.inradius + 0.36, 0, ATRIUM.portalHeight / 2)} rotation={[0, rotationY, 0]}>
        <planeGeometry args={[ATRIUM.portalWidth - 0.14, ATRIUM.portalHeight - 0.08]} />
        <meshBasicMaterial ref={glow} color="#7fe6ff" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <Hotspot
        id={hoverId}
        position={sidePoint(angle, ATRIUM.inradius - 0.3, 0, ATRIUM.portalHeight / 2)}
        rotationY={rotationY}
        size={[ATRIUM.portalWidth, ATRIUM.portalHeight, 0.6]}
        onSelect={() => navigation.goToGallery(gallery.id)}
      />
    </group>
  )
}

export function GalleryPortals() {
  return (
    <>
      {GALLERIES.map((gallery, index) => (
        <GalleryPortal key={gallery.id} gallery={gallery} side={GALLERY_SIDES[index]} />
      ))}
    </>
  )
}
