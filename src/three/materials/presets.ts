import {
  BackSide,
  Color,
  DoubleSide,
  FrontSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Material,
  type Texture,
} from 'three'
import {
  createAtriumFloorTexture,
  createGridFloorTexture,
  createPavingTexture,
  createPlanDiagramTexture,
  createScreenTexture,
  createWoodTexture,
  createStoneTexture,
} from './textures'

export type MaterialKey =
  | 'premiumWhite'
  | 'stone'
  | 'roof'
  | 'softSilver'
  | 'brushedMetal'
  | 'frostedGlass'
  | 'clearGlass'
  | 'entranceGlass'
  | 'facadeGlass'
  | 'drumGlass'
  | 'interiorGlass'
  | 'interiorGlassBack'
  | 'darkDisplayGlass'
  | 'screen'
  | 'cyanEmission'
  | 'blueEmission'
  | 'whiteEmission'
  | 'softGlow'
  | 'water'
  | 'atriumFloor'
  | 'hallFloor'
  | 'plaza'
  | 'ground'
  | 'planDiagram'
  | 'logoDark'
  | 'logoLight'
  | 'galleryWhite'
  | 'galleryWall'
  | 'galleryFloor'
  | 'innovationFloor'
  | 'paper'
  | 'wood'
  | 'fabric'
  | 'foliage'

export interface ShadowRule {
  readonly cast: boolean
  readonly receive: boolean
}

export const SHADOW_RULES: Readonly<Record<MaterialKey, ShadowRule>> = {
  premiumWhite: { cast: true, receive: true },
  stone: { cast: true, receive: true },
  roof: { cast: true, receive: true },
  softSilver: { cast: true, receive: true },
  brushedMetal: { cast: true, receive: true },
  frostedGlass: { cast: false, receive: false },
  clearGlass: { cast: false, receive: false },
  entranceGlass: { cast: false, receive: false },
  facadeGlass: { cast: false, receive: true },
  drumGlass: { cast: false, receive: false },
  interiorGlass: { cast: false, receive: false },
  interiorGlassBack: { cast: false, receive: false },
  darkDisplayGlass: { cast: false, receive: true },
  screen: { cast: false, receive: false },
  cyanEmission: { cast: false, receive: false },
  blueEmission: { cast: false, receive: false },
  whiteEmission: { cast: false, receive: false },
  softGlow: { cast: false, receive: false },
  water: { cast: false, receive: true },
  atriumFloor: { cast: false, receive: true },
  hallFloor: { cast: false, receive: true },
  plaza: { cast: false, receive: true },
  ground: { cast: false, receive: true },
  planDiagram: { cast: false, receive: true },
  logoDark: { cast: false, receive: true },
  logoLight: { cast: false, receive: false },
  galleryWhite: { cast: false, receive: true },
  galleryWall: { cast: true, receive: true },
  galleryFloor: { cast: false, receive: true },
  innovationFloor: { cast: false, receive: true },
  paper: { cast: false, receive: true },
  wood: { cast: true, receive: true },
  fabric: { cast: true, receive: true },
  foliage: { cast: true, receive: true },
}

export const ATRIUM_FLOOR_RADIUS = 16.2

function emission(hex: string, intensity: number): MeshBasicMaterial {
  return new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(intensity), toneMapped: false })
}

export class MaterialLibrary {
  readonly materials: Readonly<Record<MaterialKey, Material>>
  private readonly textures: Texture[]

  constructor(textureSize: number, anisotropy: number) {
    const stoneTexture = createStoneTexture(Math.min(textureSize, 1024), anisotropy, 1)
    const pavingTexture = createPavingTexture(Math.min(textureSize, 1024), anisotropy, 1)
    const floorTexture = createAtriumFloorTexture(textureSize, anisotropy, ATRIUM_FLOOR_RADIUS)
    const planTexture = createPlanDiagramTexture(1024, anisotropy)
    const screenTexture = createScreenTexture(anisotropy)
    const gridTexture = createGridFloorTexture(Math.min(textureSize, 1024), anisotropy)
    const woodTexture = createWoodTexture(Math.min(textureSize, 1024), anisotropy)
    this.textures = [stoneTexture, pavingTexture, floorTexture, planTexture, screenTexture, gridTexture, woodTexture]

    this.materials = {
      premiumWhite: new MeshStandardMaterial({ color: '#f2f3f4', roughness: 0.6, metalness: 0 }),
      stone: new MeshStandardMaterial({ color: '#e2e5e8', roughness: 0.48, metalness: 0 }),
      roof: new MeshStandardMaterial({ color: '#e7eaec', roughness: 0.8, metalness: 0 }),
      softSilver: new MeshStandardMaterial({ color: '#dde3e8', roughness: 0.3, metalness: 0.7 }),
      brushedMetal: new MeshStandardMaterial({ color: '#a3acb6', roughness: 0.42, metalness: 1 }),
      frostedGlass: new MeshStandardMaterial({
        color: '#eef6fa',
        roughness: 0.38,
        metalness: 0,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        side: DoubleSide,
        envMapIntensity: 0.8,
      }),
      clearGlass: new MeshStandardMaterial({
        color: '#d9edf6',
        roughness: 0.04,
        metalness: 0.1,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: DoubleSide,
        envMapIntensity: 1.7,
      }),
      entranceGlass: new MeshStandardMaterial({
        color: '#cfe4ef',
        roughness: 0.05,
        metalness: 0.15,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        side: FrontSide,
        envMapIntensity: 1.6,
      }),
      facadeGlass: new MeshStandardMaterial({ color: '#7d97aa', roughness: 0.07, metalness: 0.86, envMapIntensity: 1.3 }),
      drumGlass: new MeshStandardMaterial({ color: '#a6bfd1', roughness: 0.05, metalness: 0.9, envMapIntensity: 1.35 }),
      interiorGlass: new MeshStandardMaterial({
        color: '#e4f1f8',
        roughness: 0.03,
        metalness: 0,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        side: FrontSide,
        envMapIntensity: 1.1,
      }),
      interiorGlassBack: new MeshStandardMaterial({
        color: '#e4f1f8',
        roughness: 0.03,
        metalness: 0,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        side: BackSide,
        envMapIntensity: 1.1,
      }),
      darkDisplayGlass: new MeshStandardMaterial({ color: '#0d1620', roughness: 0.14, metalness: 0.55, envMapIntensity: 0.9 }),
      screen: new MeshBasicMaterial({ map: screenTexture, toneMapped: true }),
      cyanEmission: emission('#4fd8ff', 2.2),
      blueEmission: emission('#2f7bff', 1.9),
      whiteEmission: emission('#ffffff', 1.55),
      softGlow: new MeshBasicMaterial({ color: '#f4fbff', toneMapped: true }),
      water: new MeshStandardMaterial({ color: '#2b3d4a', roughness: 0.05, metalness: 0.35, envMapIntensity: 1.25 }),
      atriumFloor: new MeshStandardMaterial({ map: floorTexture, roughness: 0.24, metalness: 0, envMapIntensity: 0.55 }),
      hallFloor: new MeshStandardMaterial({ map: stoneTexture, roughness: 0.3, metalness: 0, envMapIntensity: 0.5 }),
      plaza: new MeshStandardMaterial({ map: pavingTexture, roughness: 0.74, metalness: 0 }),
      ground: new MeshStandardMaterial({ color: '#b9c2c4', roughness: 0.96, metalness: 0 }),
      planDiagram: new MeshStandardMaterial({ map: planTexture, roughness: 0.6, metalness: 0 }),
      logoDark: new MeshStandardMaterial({ color: '#292929', roughness: 0.42, metalness: 0.25, side: DoubleSide }),
      logoLight: new MeshBasicMaterial({ color: '#ffffff', side: DoubleSide }),
      galleryWhite: new MeshStandardMaterial({
        color: '#f6f7f8',
        roughness: 0.78,
        metalness: 0,
        emissive: '#eef2f6',
        emissiveIntensity: 0.6,
      }),
      galleryWall: new MeshStandardMaterial({
        color: '#f6f7f8',
        roughness: 0.78,
        metalness: 0,
        emissive: '#eef2f6',
        emissiveIntensity: 0.6,
      }),
      galleryFloor: new MeshStandardMaterial({
        map: stoneTexture,
        color: '#f4f5f6',
        roughness: 0.26,
        metalness: 0,
        envMapIntensity: 0.55,
        emissive: '#e9edf1',
        emissiveIntensity: 0.32,
      }),
      innovationFloor: new MeshStandardMaterial({ map: gridTexture, roughness: 0.2, metalness: 0.25, envMapIntensity: 0.9 }),
      wood: new MeshStandardMaterial({ map: woodTexture, roughness: 0.58, metalness: 0, emissive: '#3a2414', emissiveIntensity: 0.35 }),
      fabric: new MeshStandardMaterial({ color: '#2f3d4f', roughness: 0.92, metalness: 0, emissive: '#1a2533', emissiveIntensity: 0.25 }),
      foliage: new MeshStandardMaterial({ color: '#4d7a45', roughness: 0.82, metalness: 0, emissive: '#1f3a1c', emissiveIntensity: 0.3, flatShading: true }),
      paper: new MeshStandardMaterial({ color: '#fbfbfa', roughness: 0.85, metalness: 0, emissive: '#f4f6f8', emissiveIntensity: 0.2 }),
    }
  }

  get(key: MaterialKey): Material {
    return this.materials[key]
  }

  dispose(): void {
    for (const material of Object.values(this.materials)) material.dispose()
    for (const texture of this.textures) texture.dispose()
  }
}
