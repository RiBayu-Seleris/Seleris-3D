import { CatmullRomCurve3, CircleGeometry, PlaneGeometry, RingGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { degrees, type Vec3 } from '../../lib/math'
import { ATRIUM_FLOOR_RADIUS } from '../materials/presets'
import { BoxGeometry } from 'three'
import { composeMatrix, setPlanarUv, sidePoint, type GeometryBatch } from '../architecture/batch'
import { GALLERY_FRAMES, ROOM, galleryToWorld, type GalleryFrame } from '../architecture/galleries'
import { COVERED_SLITS } from '../architecture/galleryLayout'
import type { MaterialKey } from '../materials/presets'
import {
  ATRIUM,
  ENTRANCE_SIDE,
  HALF_SIDE_ANGLE,
  HALL,
  INSTALLATION,
  PORTAL,
  RING,
  SIDES,
  SIDE_ANGLE,
  SIDE_ROLES,
  SITE,
  circumradius,
  polar,
  sideAngle,
  sideLength,
} from '../architecture/plan'
import { architecturalColumn } from '../architecture/primitives/ArchitecturalColumn'
import { architecturalFrame } from '../architecture/primitives/ArchitecturalFrame'
import { glassFacade } from '../architecture/primitives/GlassFacade'
import { glassPanel } from '../architecture/primitives/GlassPanel'
import { lightRing, lightStrip } from '../architecture/primitives/LightStrip'
import { proceduralCeiling } from '../architecture/primitives/ProceduralCeiling'
import { polygonFloor, rectangleFloor } from '../architecture/primitives/ProceduralFloor'
import { proceduralWall, type WallOpening } from '../architecture/primitives/ProceduralWall'

export const PANORAMA_SIDE = 5
export const PANORAMA_WIDTH = 15.6

export const MONOLITH = { position: [-16, 0, 58] as Vec3, rotationY: degrees(28), width: 7.6, height: 2.5, depth: 0.7 }
export const BOLLARD_ROWS = 9

export interface SitePlaza {
  readonly halfWidth: number
  readonly back: number
  readonly front: number
}

export function buildSite(batch: GeometryBatch, rect?: SitePlaza): void {
  const ground = new PlaneGeometry(1800, 1800)
  ground.rotateX(-Math.PI / 2)
  ground.translate(0, -0.06, 0)
  batch.add('ground', ground)

  if (rect) {
    const plaza = new PlaneGeometry(rect.halfWidth * 2, rect.front - rect.back)
    plaza.rotateX(-Math.PI / 2)
    plaza.translate(0, -0.03, (rect.front + rect.back) / 2)
    batch.add('plaza', setPlanarUv(plaza, 6))
  } else {
    const plaza = new CircleGeometry(SITE.plazaRadius, 120)
    plaza.rotateX(-Math.PI / 2)
    plaza.translate(0, -0.03, 0)
    batch.add('plaza', setPlanarUv(plaza, 6))
  }

  const approachStart = SITE.plazaRadius - 14
  const approach = new PlaneGeometry(SITE.approachHalfWidth * 2, SITE.approachEnd - approachStart)
  approach.rotateX(-Math.PI / 2)
  approach.translate(0, -0.032, (SITE.approachEnd + approachStart) / 2)
  batch.add('plaza', setPlanarUv(approach, 6))

  const poolLength = SITE.poolEnd - SITE.poolStart
  const poolCenter = (SITE.poolEnd + SITE.poolStart) / 2
  const poolWidth = SITE.poolOuter - SITE.poolInner
  for (const sign of [-1, 1]) {
    const centerX = sign * (SITE.poolInner + poolWidth / 2)
    batch.box('water', [poolWidth, 0.06, poolLength], [centerX, 0.2, poolCenter])
    batch.box('stone', [poolWidth + 0.7, 0.34, 0.35], [centerX, 0.14, SITE.poolStart - 0.175])
    batch.box('stone', [poolWidth + 0.7, 0.34, 0.35], [centerX, 0.14, SITE.poolEnd + 0.175])
    batch.box('stone', [0.35, 0.34, poolLength], [sign * (SITE.poolInner - 0.175), 0.14, poolCenter])
    batch.box('stone', [0.35, 0.34, poolLength], [sign * (SITE.poolOuter + 0.175), 0.14, poolCenter])
    for (let index = 0; index < BOLLARD_ROWS; index += 1) {
      const z = 44 + index * 6.5
      batch.cylinder('brushedMetal', 0.09, 0.11, 0.92, [sign * SITE.bollardX, 0.43, z], 20)
      batch.cylinder('cyanEmission', 0.085, 0.085, 0.03, [sign * SITE.bollardX, 0.905, z], 20)
    }
  }

  const [mx, , mz] = MONOLITH.position
  const base = composeMatrix([mx, 0, mz], [0, MONOLITH.rotationY, 0])
  batch.box('stone', [MONOLITH.width + 0.6, 0.22, MONOLITH.depth + 0.5], [mx, 0.08, mz], [0, MONOLITH.rotationY, 0])
  batch.box(
    'premiumWhite',
    [MONOLITH.width, MONOLITH.height, MONOLITH.depth],
    [mx, 0.19 + MONOLITH.height / 2, mz],
    [0, MONOLITH.rotationY, 0],
  )
  const strip = new PlaneGeometry(MONOLITH.width - 0.6, 0.03)
  strip.applyMatrix4(composeMatrix([0, 0.42, MONOLITH.depth / 2 + 0.006]))
  strip.applyMatrix4(base)
  batch.add('cyanEmission', strip)
}

export function buildShell(batch: GeometryBatch): void {
  const facadeWidth = sideLength(RING.outerInradius)
  const facadeCenter = RING.outerInradius - RING.wallThickness / 2
  const bladeOuter = PORTAL.innerHalfWidth + PORTAL.bladeThickness
  for (let side = 0; side < SIDES; side += 1) {
    const angle = sideAngle(side)
    const entrance = side === ENTRANCE_SIDE
    const panoramic = side === PANORAMA_SIDE
    const openings: WallOpening[] = entrance
      ? [{ center: 0, width: PORTAL.innerHalfWidth * 2, bottom: 0, top: RING.facadeTop }]
      : panoramic
        ? [{ center: 0, width: PANORAMA_WIDTH, bottom: 0.5, top: RING.facadeTop - 0.4 }]
        : RING.slitOffsets.map((offset) => ({
          center: offset,
          width: RING.slitWidth,
          bottom: RING.slitBottom,
          top: RING.slitTop,
        }))
    proceduralWall(batch, {
      material: 'premiumWhite',
      angle,
      radius: facadeCenter,
      width: facadeWidth,
      height: RING.facadeTop,
      thickness: RING.wallThickness,
      openings,
    })
    if (panoramic) {
      glassFacade(batch, {
        angle,
        radius: RING.outerInradius - 0.25,
        bottom: 0.5,
        width: PANORAMA_WIDTH,
        height: RING.facadeTop - 0.9,
        columns: 6,
        rows: 2,
        frame: 'softSilver',
        mullion: 0.1,
        depth: 0.26,
        outerGlass: 'drumGlass',
        innerGlass: 'interiorGlass',
      })
    } else if (!entrance) {
      for (const offset of RING.slitOffsets) {
        glassPanel(batch, {
          material: 'facadeGlass',
          angle,
          radius: RING.outerInradius - 0.32,
          along: offset,
          bottom: RING.slitBottom,
          width: RING.slitWidth,
          height: RING.slitTop - RING.slitBottom,
          facing: 'outward',
        })
        architecturalFrame(batch, {
          angle,
          radius: RING.outerInradius - 0.16,
          along: offset,
          bottom: RING.slitBottom,
          width: RING.slitWidth,
          height: RING.slitTop - RING.slitBottom,
          depth: 0.32,
          lining: 'softSilver',
          liningThickness: 0.035,
        })
      }
    }
    const bands: [number, number][] = entrance
      ? [
          [-facadeWidth / 2, -bladeOuter],
          [bladeOuter, facadeWidth / 2],
        ]
      : [[-facadeWidth / 2, facadeWidth / 2]]
    for (const [from, to] of bands) {
      batch.sideBox('stone', angle, RING.outerInradius - 0.19, (from + to) / 2, 0, [to - from, 0.5, 0.62])
    }
    batch.sideBox('darkDisplayGlass', angle, RING.outerInradius - 0.42, 0, RING.facadeTop, [
      facadeWidth,
      RING.roofBottom - RING.facadeTop,
      0.5,
    ])
    lightStrip(
      batch,
      'cyanEmission',
      sidePoint(angle, RING.outerInradius - 0.15, -facadeWidth / 2, RING.facadeTop + 0.06),
      sidePoint(angle, RING.outerInradius - 0.15, facadeWidth / 2, RING.facadeTop + 0.06),
      0.035,
    )
  }
  batch.polygonRing('roof', ATRIUM.outerInradius, RING.outerInradius + RING.roofOverhang, RING.roofBottom, RING.roofTop)

  batch.polygonRing('premiumWhite', ATRIUM.inradius - 0.15, ATRIUM.outerInradius + 0.05, ATRIUM.wallTop, ATRIUM.beamTop)
  lightRing(batch, 'cyanEmission', ATRIUM.inradius - 0.13, ATRIUM.wallTop - 0.03, 0.05)

  const clerestoryHeight = ATRIUM.clerestoryTop - ATRIUM.beamTop
  const latticeRadius = ATRIUM.outerInradius + 0.13
  const latticeLength = sideLength(latticeRadius)
  for (let side = 0; side < SIDES; side += 1) {
    const angle = sideAngle(side)
    glassPanel(batch, {
      material: 'drumGlass',
      angle,
      radius: ATRIUM.outerInradius,
      bottom: ATRIUM.beamTop,
      width: sideLength(ATRIUM.outerInradius),
      height: clerestoryHeight,
      facing: 'outward',
    })
    glassPanel(batch, {
      material: 'interiorGlass',
      angle,
      radius: ATRIUM.outerInradius - 0.18,
      bottom: ATRIUM.beamTop,
      width: sideLength(ATRIUM.outerInradius - 0.18),
      height: clerestoryHeight,
      facing: 'inward',
    })
    const up = polar(1, angle)
    const point = (along: number, y: number) => sidePoint(angle, latticeRadius, along, y)
    const half = latticeLength / 2
    const low = ATRIUM.beamTop
    const high = ATRIUM.clerestoryTop
    batch.beam('softSilver', point(-half, low), point(0, high), 0.14, 0.24, up)
    batch.beam('softSilver', point(0, high), point(half, low), 0.14, 0.24, up)
    batch.beam('softSilver', point(-half, high), point(0, low), 0.14, 0.24, up)
    batch.beam('softSilver', point(0, low), point(half, high), 0.14, 0.24, up)
    const vertexAngle = angle + HALF_SIDE_ANGLE
    const vertex = circumradius(latticeRadius)
    batch.beam('softSilver', polar(vertex, vertexAngle, low), polar(vertex, vertexAngle, high), 0.2, 0.28, polar(1, vertexAngle))
  }

  batch.polygonRing('premiumWhite', ATRIUM.inradius - 0.4, ATRIUM.outerInradius + 0.42, ATRIUM.clerestoryTop, ATRIUM.crownTop)
  lightRing(batch, 'cyanEmission', ATRIUM.inradius - 0.38, ATRIUM.clerestoryTop - 0.03, 0.05)

  const domeProfile = (offset: number) =>
    Array.from({ length: 9 }, (_, index) => {
      const t = index / 8
      const inradius = ATRIUM.oculusInradius + (ATRIUM.inradius - ATRIUM.oculusInradius) * Math.cos((t * Math.PI) / 2)
      const y = ATRIUM.crownTop + (ATRIUM.domeTop - ATRIUM.crownTop) * Math.sin((t * Math.PI) / 2)
      return new Vector2(circumradius(inradius) + offset, y + offset * 0.4)
    })
  batch.lathe('drumGlass', domeProfile(0))
  batch.lathe('interiorGlassBack', domeProfile(-0.06))
  for (let index = 0; index < SIDES; index += 1) {
    const vertexAngle = HALF_SIDE_ANGLE + index * SIDE_ANGLE
    const points = domeProfile(0.09).map((point) => new Vector3(...polar(point.x, vertexAngle, point.y)))
    batch.add('softSilver', new TubeGeometry(new CatmullRomCurve3(points), 28, 0.09, 8, false))
  }
  for (const t of [0.36, 0.7]) {
    const inradius = ATRIUM.oculusInradius + (ATRIUM.inradius - ATRIUM.oculusInradius) * Math.cos((t * Math.PI) / 2)
    const y = ATRIUM.crownTop + (ATRIUM.domeTop - ATRIUM.crownTop) * Math.sin((t * Math.PI) / 2)
    batch.polygonRing('softSilver', inradius - 0.06, inradius + 0.14, y - 0.06, y + 0.08)
  }
  batch.polygonRing('premiumWhite', ATRIUM.oculusInradius, ATRIUM.oculusInradius + 0.9, ATRIUM.domeTop - 0.1, ATRIUM.domeTop + 0.45)
  lightRing(batch, 'cyanEmission', ATRIUM.oculusInradius + 0.02, ATRIUM.domeTop - 0.13, 0.05)

  const portalZ = RING.outerInradius
  const frontZ = portalZ + PORTAL.depth
  const bladeCenter = PORTAL.innerHalfWidth + PORTAL.bladeThickness / 2
  for (const sign of [-1, 1]) {
    batch.box('premiumWhite', [PORTAL.bladeThickness, PORTAL.top, PORTAL.depth + 0.4], [
      sign * bladeCenter,
      PORTAL.top / 2,
      portalZ + PORTAL.depth / 2 - 0.2,
    ])
    batch.box('softSilver', [0.04, PORTAL.beamBottom, PORTAL.depth - 0.2], [
      sign * (PORTAL.innerHalfWidth - 0.02),
      PORTAL.beamBottom / 2,
      portalZ + PORTAL.depth / 2,
    ])
  }
  batch.box('premiumWhite', [bladeOuter * 2, PORTAL.top - PORTAL.beamBottom, PORTAL.depth + 0.4], [
    0,
    (PORTAL.top + PORTAL.beamBottom) / 2,
    portalZ + PORTAL.depth / 2 - 0.2,
  ])
  batch.box('cyanEmission', [PORTAL.innerHalfWidth * 2 - 0.2, 0.02, 0.05], [0, PORTAL.beamBottom - 0.012, frontZ - 0.3])
  for (const x of [-3, 0, 3]) {
    batch.cylinder('whiteEmission', 0.16, 0.16, 0.02, [x, PORTAL.beamBottom - 0.012, portalZ + 1.7], 24)
  }

  const facadeZ = HALL.end - 0.1
  const doorBand = PORTAL.doorHeight
  const sidePanel = PORTAL.innerHalfWidth - PORTAL.doorWidth / 2
  for (const sign of [-1, 1]) {
    glassFacade(batch, {
      angle: Math.PI,
      radius: facadeZ,
      along: sign * (PORTAL.doorWidth / 2 + sidePanel / 2),
      bottom: 0,
      width: sidePanel,
      height: doorBand,
      columns: 1,
      rows: 1,
      frame: 'softSilver',
      mullion: 0.09,
      depth: 0.2,
      outerGlass: 'entranceGlass',
    })
  }
  glassFacade(batch, {
    angle: Math.PI,
    radius: facadeZ,
    bottom: doorBand,
    width: PORTAL.innerHalfWidth * 2,
    height: PORTAL.beamBottom - doorBand,
    columns: 4,
    rows: 2,
    frame: 'softSilver',
    mullion: 0.09,
    depth: 0.2,
    outerGlass: 'entranceGlass',
  })
  batch.box('premiumWhite', [PORTAL.innerHalfWidth * 2, PORTAL.beamBottom - HALL.ceiling, 0.12], [
    0,
    (PORTAL.beamBottom + HALL.ceiling) / 2,
    facadeZ - 0.2,
  ])
}

export function buildHall(batch: GeometryBatch): void {
  const length = HALL.end - HALL.start
  const centerZ = (HALL.end + HALL.start) / 2
  rectangleFloor(batch, 'hallFloor', -HALL.halfWidth - 0.4, HALL.halfWidth + 0.4, HALL.start, HALL.end + 0.1)
  for (const sign of [-1, 1]) {
    batch.box('premiumWhite', [HALL.wallThickness, RING.roofBottom, length], [
      sign * (HALL.halfWidth + HALL.wallThickness / 2),
      RING.roofBottom / 2,
      centerZ,
    ])
    for (const z of [19.2, 23, 26.8, 30.6]) {
      batch.box('cyanEmission', [0.02, 6.7, 0.04], [sign * (HALL.halfWidth - 0.012), 3.6, z])
    }
    batch.box('whiteEmission', [0.05, 0.02, length - 0.4], [sign * (HALL.halfWidth - 0.03), 0.012, centerZ])
  }
  proceduralCeiling(batch, {
    material: 'premiumWhite',
    x0: -HALL.halfWidth,
    x1: HALL.halfWidth,
    z0: HALL.start,
    z1: HALL.end - 0.2,
    height: HALL.ceiling,
    thickness: 0.3,
    light: 'whiteEmission',
    slots: [
      { x: -1.7, width: 0.14 },
      { x: 1.7, width: 0.14 },
    ],
    slotInset: 1.2,
  })
}

export function buildAtrium(batch: GeometryBatch): void {
  polygonFloor(batch, 'atriumFloor', ATRIUM.outerInradius, ATRIUM_FLOOR_RADIUS)
  const wallCenter = ATRIUM.inradius + ATRIUM.wallThickness / 2
  const wallWidth = sideLength(ATRIUM.outerInradius)
  for (let side = 0; side < SIDES; side += 1) {
    const angle = sideAngle(side)
    const role = SIDE_ROLES[side]
    const openings: WallOpening[] =
      role === 'gallery'
        ? [{ center: 0, width: ATRIUM.portalWidth, bottom: 0, top: ATRIUM.portalHeight }]
        : role === 'entrance'
          ? [{ center: 0, width: ATRIUM.entranceWidth, bottom: 0, top: ATRIUM.entranceHeight }]
          : []
    proceduralWall(batch, {
      material: 'premiumWhite',
      angle,
      radius: wallCenter,
      width: wallWidth,
      height: ATRIUM.wallTop,
      thickness: ATRIUM.wallThickness,
      openings,
    })
    if (role === 'gallery') {
      architecturalFrame(batch, {
        angle,
        radius: wallCenter,
        width: ATRIUM.portalWidth,
        height: ATRIUM.portalHeight,
        depth: ATRIUM.wallThickness + 0.3,
        lining: 'softSilver',
        liningThickness: 0.06,
        light: 'cyanEmission',
        lightFace: ATRIUM.inradius,
        lightGap: 0.12,
        lightWidth: 0.045,
      })
      buildCorridorStub(batch, angle)
    } else if (role === 'entrance') {
      architecturalFrame(batch, {
        angle,
        radius: wallCenter,
        width: ATRIUM.entranceWidth,
        height: ATRIUM.entranceHeight,
        depth: ATRIUM.wallThickness + 0.3,
        lining: 'softSilver',
        liningThickness: 0.06,
        light: 'whiteEmission',
        lightFace: ATRIUM.inradius,
        lightGap: 0.12,
        lightWidth: 0.04,
      })
    } else if (role === 'plaque-brand' || role === 'plaque-founded') {
      batch.sideBox('brushedMetal', angle, ATRIUM.inradius - 0.03, 0, 1.25, [2.3, 0.7, 0.06])
      for (const offset of [-3.1, 3.1]) {
        batch.sideBox('cyanEmission', angle, ATRIUM.inradius - 0.012, offset, 0.3, [0.035, 8.3, 0.02])
      }
    } else if (role === 'timeline') {
      batch.sideBox('cyanEmission', angle, ATRIUM.inradius - 0.012, 0, 4.385, [6.6, 0.03, 0.02])
    }
  }

  for (let index = 0; index < SIDES; index += 1) {
    const vertexAngle = HALF_SIDE_ANGLE + index * SIDE_ANGLE
    architecturalColumn(batch, {
      position: polar(circumradius(ATRIUM.inradius) - 0.14, vertexAngle, 0),
      height: ATRIUM.wallTop,
      radiusBottom: 0.5,
      radiusTop: 0.42,
      material: 'premiumWhite',
      base: 'softSilver',
      light: 'cyanEmission',
    })
  }
  lightRing(batch, 'whiteEmission', ATRIUM.inradius - 0.07, 0.001, 0.05, 0.018)
  buildPlinth(batch)
}

function buildCorridorStub(batch: GeometryBatch, angle: number): void {
  const start = ATRIUM.outerInradius
  const depth = ROOM.start - 0.4 - start
  const center = start + depth / 2
  const width = ATRIUM.portalWidth
  const height = ATRIUM.portalHeight
  batch.sideBox('galleryFloor', angle, center, 0, -0.3, [width + 0.8, 0.3, depth])
  batch.sideBox('galleryWhite', angle, center, -(width / 2 + 0.2), 0, [0.4, height + 0.3, depth])
  batch.sideBox('galleryWhite', angle, center, width / 2 + 0.2, 0, [0.4, height + 0.3, depth])
  batch.sideBox('galleryWhite', angle, center, 0, height, [width + 0.8, 0.3, depth])
}

function galleryBox(batch: GeometryBatch, frame: GalleryFrame, material: MaterialKey, size: Vec3, center: Vec3): void {
  batch.box(material, size, galleryToWorld(frame, center[0], center[1], center[2]), [0, -frame.angle, 0])
}

function galleryFloor(batch: GeometryBatch, frame: GalleryFrame, material: MaterialKey): void {
  const width = frame.right - frame.left + 0.8
  const length = ROOM.depth + 0.6
  const geometry = new BoxGeometry(width, 0.3, length).toNonIndexed()
  const [x, , z] = galleryToWorld(frame, (frame.left + frame.right) / 2, 0, -ROOM.depth / 2 + 0.1)
  geometry.applyMatrix4(composeMatrix([x, -0.15, z], [0, -frame.angle, 0]))
  batch.add(material, setPlanarUv(geometry, 4))
}

export function buildGalleryRooms(batch: GeometryBatch): void {
  for (const frame of GALLERY_FRAMES) {
    const { left, right } = frame
    const depth = ROOM.depth
    const top = ROOM.height + 0.4
    galleryFloor(batch, frame, frame.id === 'innovation' ? 'innovationFloor' : 'galleryFloor')
    galleryBox(batch, frame, 'galleryWhite', [0.4, top, depth + 0.5], [left - 0.2, top / 2, -depth / 2 + 0.15])
    galleryBox(batch, frame, 'galleryWhite', [0.4, top, depth + 0.5], [right + 0.2, top / 2, -depth / 2 + 0.15])
    const vestibule = ROOM.vestibuleHalfWidth
    galleryBox(batch, frame, 'galleryWhite', [-vestibule - left + 0.4, top, 0.4], [(left - 0.4 - vestibule) / 2, top / 2, 0.2])
    galleryBox(batch, frame, 'galleryWhite', [right + 0.4 - vestibule, top, 0.4], [(right + 0.4 + vestibule) / 2, top / 2, 0.2])
    galleryBox(batch, frame, 'galleryWhite', [vestibule * 2, top - ATRIUM.portalHeight, 0.4], [
      0,
      (top + ATRIUM.portalHeight) / 2,
      0.2,
    ])
    galleryBox(batch, frame, 'galleryWhite', [right - left + 0.8, 0.35, depth + 0.6], [
      (left + right) / 2,
      ROOM.height + 0.175,
      -depth / 2 + 0.1,
    ])
    const span = right - left
    for (const ratio of [0.28, 0.72]) {
      galleryBox(batch, frame, 'whiteEmission', [0.16, 0.02, depth - 2.2], [left + span * ratio, ROOM.height - 0.012, -depth / 2])
    }
    for (const x of [left + 0.03, right - 0.03]) {
      galleryBox(batch, frame, 'whiteEmission', [0.04, 0.02, depth - 0.4], [x, 0.012, -depth / 2])
    }
    const covered = COVERED_SLITS[frame.id]
    if (frame.id !== 'future') {
      const visibleSlits = RING.slitOffsets.filter(
        (offset) =>
          covered !== 'all' &&
          !covered.includes(offset) &&
          offset - RING.slitWidth / 2 >= left &&
          offset + RING.slitWidth / 2 <= right,
      )
      const edges = [left, ...visibleSlits.flatMap((offset) => [offset - RING.slitWidth / 2, offset + RING.slitWidth / 2]), right]
      for (let index = 0; index < edges.length; index += 2) {
        const from = edges[index]
        const to = edges[index + 1]
        if (to - from > 0.01) {
          galleryBox(batch, frame, 'galleryWhite', [to - from, top, 0.12], [(from + to) / 2, top / 2, -depth + 0.07])
        }
      }
      for (const offset of visibleSlits) {
        galleryBox(batch, frame, 'galleryWhite', [RING.slitWidth, RING.slitBottom, 0.12], [offset, RING.slitBottom / 2, -depth + 0.07])
        galleryBox(batch, frame, 'galleryWhite', [RING.slitWidth, top - RING.slitTop, 0.12], [offset, (top + RING.slitTop) / 2, -depth + 0.07])
      }
      for (const offset of visibleSlits) {
        const [x, , z] = galleryToWorld(frame, offset, 0, -depth + 0.06)
        batch.plane('interiorGlass', RING.slitWidth, RING.slitTop - RING.slitBottom, [x, (RING.slitTop + RING.slitBottom) / 2, z], [
          0,
          -frame.angle,
          0,
        ])
      }
    }
  }
}

export function buildPlinth(batch: GeometryBatch): void {
  batch.cylinder('stone', INSTALLATION.plinthRadius, INSTALLATION.plinthRadius, 0.16, [0, 0.08, 0], 96)
  batch.cylinder('premiumWhite', INSTALLATION.topRadius + 0.45, INSTALLATION.topRadius + 0.45, 0.2, [0, 0.26, 0], 96)
  batch.cylinder('darkDisplayGlass', INSTALLATION.topRadius, INSTALLATION.topRadius, 0.04, [0, 0.38, 0], 96)
  const ring = (inner: number, outer: number, material: 'cyanEmission' | 'blueEmission') => {
    const geometry = new RingGeometry(inner, outer, 128)
    geometry.rotateX(-Math.PI / 2)
    geometry.translate(0, 0.402, 0)
    batch.add(material, geometry)
  }
  ring(INSTALLATION.topRadius - 0.07, INSTALLATION.topRadius, 'cyanEmission')
  for (const radius of [1.6, 2.9, 4.1]) ring(radius, radius + 0.014, 'blueEmission')
}
