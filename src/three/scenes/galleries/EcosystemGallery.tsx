import { useMemo } from 'react'
import { CLIENT_LOGOS, PARTNER_LOGOS } from '../../../content/network'
import { PRODUCTS, type Product } from '../../../content/products'
import { useExperience } from '../../../state/experience'
import { navigation } from '../../../state/navigation'
import { frameOf } from '../../architecture/galleries'
import { Hotspot } from '../../components/Hotspot'
import { FONTS } from '../../fonts'
import { useMaterials } from '../../materials/MaterialsContext'
import { GalleryGroup, Label, MUTED, PhotoFrame } from './exhibits'
import { useGalleryRegistration, type BlockerSpec, type NearbySpec } from './galleryHooks'
import { NETWORK_Z, NetworkWall } from './NetworkWall'
import { ProductHologram } from './ProductHologram'

const FRAME = frameOf('ecosystem')
const HUB: readonly [number, number] = [0, -6]
const ARC_RADIUS = 5.2
const SPREAD = 1.15

function kioskPlacement(index: number): { x: number; z: number; rotation: number } {
  const t = PRODUCTS.length === 1 ? 0 : index / (PRODUCTS.length - 1)
  const angle = -SPREAD + t * SPREAD * 2
  const x = HUB[0] + Math.sin(angle) * ARC_RADIUS
  const z = HUB[1] - Math.cos(angle) * ARC_RADIUS
  return { x, z, rotation: -angle }
}

function selectProduct(product: Product) {
  const state = useExperience.getState()
  state.selectProduct(product.id)
  state.setPanelHidden(false)
  if (state.walking) return
  const showing = state.station === 'ecosystem-products' || state.station === 'ecosystem-entry'
  if (!showing || state.destination !== null) void navigation.goTo('ecosystem-products')
}

function Kiosk({ product, index, selected }: { product: Product; index: number; selected: boolean }) {
  const library = useMaterials()
  const { x, z, rotation } = kioskPlacement(index)
  return (
    <group position={[x, 0, z]} rotation={[0, rotation, 0]}>
      <mesh material={library.get('galleryWhite')} position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.95, 1, 0.55]} />
      </mesh>
      <mesh position={[0, 0.03, 0.282]}>
        <boxGeometry args={[0.8, 0.025, 0.01]} />
        <meshBasicMaterial color={product.color} toneMapped={false} />
      </mesh>
      <group position={[0, 1.14, 0.06]} rotation={[-0.42, 0, 0]}>
        <PhotoFrame
          url={product.logo}
          width={0.92}
          height={0.5}
          position={[0, 0, 0]}
          rotationY={0}
          fit="contain"
          hoverId={`product:${product.id}`}
          onSelect={() => selectProduct(product)}
          selected={selected}
        />
      </group>
      <Label text={product.name} size={0.085} font={FONTS.semibold} position={[0, 0.72, 0.29]} />
      <Hotspot id={`product:${product.id}`} position={[0, 0.7, 0.1]} size={[1, 1.5, 0.7]} onSelect={() => selectProduct(product)} />
    </group>
  )
}

export function EcosystemGallery() {
  const language = useExperience((state) => state.language)
  const selected = useExperience((state) => state.selectedProduct)
  const library = useMaterials()
  const placements = useMemo(() => PRODUCTS.map((_, index) => kioskPlacement(index)), [])
  const nearby = useMemo<NearbySpec[]>(
    () => [
      ...PRODUCTS.map((product, index) => ({ id: `product:${product.id}`, x: placements[index].x, z: placements[index].z, reach: 2.6 })),
      { id: 'spot:ecosystem-partners', x: FRAME.left, z: NETWORK_Z, reach: 5.5 },
      { id: 'spot:ecosystem-clients', x: FRAME.right, z: NETWORK_Z, reach: 5.5 },
    ],
    [placements],
  )
  const blockers = useMemo<BlockerSpec[]>(
    () => [...placements.map((placement) => ({ x: placement.x, z: placement.z, radius: 0.75 })), { x: HUB[0], z: HUB[1], radius: 1.5 }],
    [placements],
  )
  useGalleryRegistration(FRAME, nearby, blockers)
  return (
    <GalleryGroup frame={FRAME}>
      <ProductHologram hub={HUB} />
      <group position={[HUB[0], 0, HUB[1]]}>
        <mesh material={library.get('galleryWhite')} position={[0, 0.09, 0]} receiveShadow>
          <cylinderGeometry args={[1.1, 1.18, 0.18, 64]} />
        </mesh>
        <mesh material={library.get('darkDisplayGlass')} position={[0, 0.185, 0]}>
          <cylinderGeometry args={[0.96, 0.96, 0.012, 64]} />
        </mesh>
        <mesh material={library.get('cyanEmission')} position={[0, 0.193, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.9, 0.96, 96]} />
        </mesh>
        <group position={[0, 0.197, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <Label text="SELERIS" size={0.17} spacing={0.5} color="#ffffff" position={[0, 0, 0]} />
        </group>
      </group>
      {placements.map((placement, index) => {
        const dx = placement.x - HUB[0]
        const dz = placement.z - HUB[1]
        const length = Math.hypot(dx, dz) - 1.25 - 0.35
        const angle = Math.atan2(dx, dz)
        return (
          <mesh
            key={PRODUCTS[index].id}
            material={library.get(PRODUCTS[index].id === selected ? 'cyanEmission' : 'blueEmission')}
            position={[HUB[0] + Math.sin(angle) * (1.25 + length / 2), 0.008, HUB[1] + Math.cos(angle) * (1.25 + length / 2)]}
            rotation={[0, angle, 0]}
          >
            <boxGeometry args={[0.025, 0.01, length]} />
          </mesh>
        )
      })}
      {PRODUCTS.map((product, index) => (
        <Kiosk key={product.id} product={product} index={index} selected={product.id === selected} />
      ))}
      <NetworkWall
        logos={PARTNER_LOGOS}
        x={FRAME.left + 0.02}
        z={NETWORK_Z}
        side="left"
        title={language === 'id' ? 'Mitra Seleris' : 'Seleris partners'}
        station="ecosystem-partners"
        language={language}
      />
      <NetworkWall
        logos={CLIENT_LOGOS}
        x={FRAME.right - 0.02}
        z={NETWORK_Z}
        side="right"
        title={language === 'id' ? 'Klien Seleris' : 'Seleris clients'}
        station="ecosystem-clients"
        language={language}
      />
      <group position={[HUB[0], 0.012, HUB[1] + 1.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <Label
          text={language === 'id' ? 'Pilih instalasi produk untuk melihat detailnya' : 'Select a product installation to see its details'}
          size={0.085}
          color={MUTED}
          font={FONTS.regular}
          spacing={0.06}
          position={[0, 0, 0]}
        />
      </group>
    </GalleryGroup>
  )
}
