import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, CylinderGeometry, DoubleSide, MeshBasicMaterial, PlaneGeometry, Vector3, type Group } from 'three'
import { productById } from '../../../content/products'
import { useExperience } from '../../../state/experience'
import { Hotspot } from '../../components/Hotspot'
import { FONTS } from '../../fonts'
import { INK, ImagePlane, Label, MUTED, NAVY } from './exhibits'

const CARD_W = 2.8
const CARD_H = 1.86
const CARD_Y = 2.85

export function ProductHologram({ hub }: { hub: readonly [number, number] }) {
  const selected = useExperience((state) => state.selectedProduct)
  const language = useExperience((state) => state.language)
  const product = selected ? productById(selected) : undefined
  const pivot = useRef<Group>(null)
  const card = useRef<Group>(null)
  const appear = useRef(0)
  const local = useMemo(() => new Vector3(), [])
  const parts = useMemo(
    () => ({
      beam: new CylinderGeometry(1.3, 0.92, 2.05, 48, 1, true).translate(0, 1.2, 0),
      beamMaterial: new MeshBasicMaterial({
        color: '#4fd8ff',
        transparent: true,
        opacity: 0.07,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
      glow: new PlaneGeometry(CARD_W + 0.1, CARD_H + 0.1),
      glowMaterial: new MeshBasicMaterial({
        color: '#4fd8ff',
        transparent: true,
        opacity: 0.32,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
      panel: new PlaneGeometry(CARD_W, CARD_H),
      panelMaterial: new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, side: DoubleSide }),
      accent: new PlaneGeometry(CARD_W, 0.05),
    }),
    [],
  )
  const accent = useMemo(
    () => new MeshBasicMaterial({ color: new Color(product?.color ?? '#4fd8ff').multiplyScalar(1.4), toneMapped: false }),
    [product?.color],
  )

  useEffect(() => () => accent.dispose(), [accent])

  useEffect(
    () => () => {
      for (const part of Object.values(parts)) part.dispose()
    },
    [parts],
  )

  useEffect(() => {
    appear.current = 0
  }, [product])

  useFrame(({ camera, clock }, delta) => {
    const holder = pivot.current
    if (!holder?.parent) return
    local.copy(camera.position)
    holder.parent.worldToLocal(local)
    const target = Math.atan2(local.x, local.z)
    const current = holder.rotation.y
    const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current))
    holder.rotation.y = current + difference * (1 - Math.exp(-6 * Math.min(delta, 0.1)))
    appear.current = Math.min(1, appear.current + delta * 2.4)
    const eased = 1 - (1 - appear.current) ** 3
    if (card.current) {
      card.current.scale.set(0.92 + eased * 0.08, Math.max(eased, 0.02), 1)
      card.current.position.y = CARD_Y + Math.sin(clock.elapsedTime * 1.3) * 0.03
    }
  })

  return (
    <group position={[hub[0], 0, hub[1]]}>
      <mesh geometry={parts.beam} material={parts.beamMaterial} />
      <group ref={pivot}>
        <group ref={card} position={[0, CARD_Y, 0]}>
          <mesh geometry={parts.glow} material={parts.glowMaterial} position={[0, 0, -0.01]} renderOrder={-2} />
          <mesh geometry={parts.panel} material={parts.panelMaterial} renderOrder={-1} />
          <mesh geometry={parts.accent} material={accent} position={[0, CARD_H / 2 - 0.025, 0.004]} />
          {product ? (
            <>
              <ImagePlane url={product.logo} width={1.5} height={0.46} position={[0, 0.5, 0.012]} />
              <Label text={product.name} size={0.15} font={FONTS.semibold} color={INK} position={[0, 0.14, 0.012]} />
              <Label
                text={product.tagline[language]}
                size={0.082}
                font={FONTS.medium}
                color={NAVY}
                maxWidth={CARD_W - 0.4}
                position={[0, -0.06, 0.012]}
              />
              <Label
                text={product.description[language]}
                size={0.066}
                font={FONTS.regular}
                color={MUTED}
                maxWidth={CARD_W - 0.5}
                lineHeight={1.45}
                anchorY="top"
                position={[0, -0.2, 0.012]}
              />
              <Label
                text={language === 'id' ? 'BUKA SITUS PRODUK' : 'VISIT PRODUCT SITE'}
                size={0.06}
                spacing={0.24}
                font={FONTS.semibold}
                color={NAVY}
                position={[0, -CARD_H / 2 + 0.16, 0.012]}
              />
              <Hotspot
                id={`product-site:${product.id}`}
                position={[0, -CARD_H / 2 + 0.16, 0.05]}
                size={[1.3, 0.22, 0.06]}
                onSelect={() => window.open(product.url, '_blank', 'noopener,noreferrer')}
              />
            </>
          ) : (
            <>
              <Label
                text={language === 'id' ? 'Pilih salah satu produk' : 'Choose a product'}
                size={0.15}
                font={FONTS.semibold}
                color={INK}
                position={[0, 0.12, 0.012]}
              />
              <Label
                text={
                  language === 'id'
                    ? 'Klik produk di sekeliling untuk melihat detailnya di sini.'
                    : 'Click any product around you to see its details here.'
                }
                size={0.075}
                font={FONTS.regular}
                color={MUTED}
                maxWidth={CARD_W - 0.5}
                position={[0, -0.14, 0.012]}
              />
            </>
          )}
        </group>
      </group>
    </group>
  )
}
