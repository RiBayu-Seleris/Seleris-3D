import { ShapeGeometry, type BufferGeometry } from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import logoSvg from '../../assets/brand/seleris-logo-dark.svg?raw'

interface LogoShape {
  readonly geometry: BufferGeometry
  readonly aspect: number
}

let cachedLogo: LogoShape | null = null

export function logoShape(): LogoShape {
  if (cachedLogo) return cachedLogo
  const data = new SVGLoader().parse(logoSvg)
  const parts: BufferGeometry[] = []
  for (const path of data.paths) {
    for (const shape of path.toShapes()) parts.push(new ShapeGeometry(shape, 8))
  }
  const merged = mergeGeometries(parts, false)
  for (const part of parts) part.dispose()
  if (!merged) throw new Error('Logo geometry could not be created')
  merged.computeBoundingBox()
  const box = merged.boundingBox
  if (!box) throw new Error('Logo bounds missing')
  const width = box.max.x - box.min.x
  const height = box.max.y - box.min.y
  merged.translate(-(box.min.x + width / 2), -(box.min.y + height / 2), 0)
  merged.scale(1 / width, -1 / width, 1)
  merged.computeBoundingSphere()
  cachedLogo = { geometry: merged, aspect: height / width }
  return cachedLogo
}
