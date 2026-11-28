export type QualityTier = 'high' | 'medium' | 'low'

export interface QualitySettings {
  readonly dpr: [number, number]
  readonly shadows: boolean
  readonly shadowMapSize: number
  readonly bloom: boolean
  readonly ambientOcclusion: boolean
  readonly multisampling: number
  readonly environmentResolution: number
  readonly installationDensity: number
  readonly pulses: number
  readonly textureSize: number
}

export const QUALITY: Readonly<Record<QualityTier, QualitySettings>> = {
  high: {
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 4096,
    bloom: true,
    ambientOcclusion: false,
    multisampling: 2,
    environmentResolution: 256,
    installationDensity: 1,
    pulses: 22,
    textureSize: 2048,
  },
  medium: {
    dpr: [1, 1.25],
    shadows: true,
    shadowMapSize: 2048,
    bloom: true,
    ambientOcclusion: false,
    multisampling: 2,
    environmentResolution: 128,
    installationDensity: 0.72,
    pulses: 12,
    textureSize: 1024,
  },
  low: {
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 1024,
    bloom: false,
    ambientOcclusion: false,
    multisampling: 0,
    environmentResolution: 64,
    installationDensity: 0.48,
    pulses: 0,
    textureSize: 1024,
  },
}

const WEAK_GPU = /(mali-[gt][0-9]{1,2}\b|adreno \(tm\) [3-5][0-9]{2}|powervr|intel\(r\) (hd|uhd) graphics [0-9]{3}\b|swiftshader|llvmpipe)/i

function rendererName(): string {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    if (!gl) return ''
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return String(name ?? '')
  } catch {
    return ''
  }
}

export function detectQuality(): QualityTier {
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const shortSide = Math.min(window.screen.width, window.screen.height)
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency ?? 8
  const gpu = rendererName()

  if (coarse && shortSide < 600) return 'low'
  if (WEAK_GPU.test(gpu)) return coarse ? 'low' : 'medium'
  if (coarse || memory <= 4 || cores <= 4) return 'medium'
  return 'high'
}

export function lowerTier(tier: QualityTier): QualityTier {
  if (tier === 'high') return 'medium'
  return 'low'
}
