import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'
import { seededRandom } from '../../lib/math'

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is not available')
  return [canvas, context]
}

function finish(canvas: HTMLCanvasElement, anisotropy: number, repeat: number | null = null): Texture {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = anisotropy
  if (repeat !== null) {
    texture.wrapS = RepeatWrapping
    texture.wrapT = RepeatWrapping
    texture.repeat.set(repeat, repeat)
  }
  texture.needsUpdate = true
  return texture
}

function paintStone(
  context: CanvasRenderingContext2D,
  size: number,
  base: readonly [number, number, number],
  grain: number,
  cloud: number,
  seed: number,
): void {
  const random = seededRandom(seed)
  const cells = 16
  const grid: number[] = []
  for (let index = 0; index < (cells + 1) * (cells + 1); index += 1) grid.push(random() * 2 - 1)
  const sampleCloud = (x: number, y: number) => {
    const gx = (x / size) * cells
    const gy = (y / size) * cells
    const ix = Math.floor(gx)
    const iy = Math.floor(gy)
    const fx = gx - ix
    const fy = gy - iy
    const sx = fx * fx * (3 - 2 * fx)
    const sy = fy * fy * (3 - 2 * fy)
    const at = (cx: number, cy: number) => grid[(cy % cells) * (cells + 1) + (cx % cells)]
    const top = at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx
    const bottom = at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx
    return top * (1 - sy) + bottom * sy
  }
  const image = context.createImageData(size, size)
  const data = image.data
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4
      const shade = (random() * 2 - 1) * grain + sampleCloud(x, y) * cloud
      data[offset] = base[0] + shade
      data[offset + 1] = base[1] + shade
      data[offset + 2] = base[2] + shade * 1.05
      data[offset + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
}

export function createStoneTexture(size: number, anisotropy: number, repeat: number): Texture {
  const [canvas, context] = createCanvas(size)
  paintStone(context, size, [233, 235, 237], 3.2, 5, 11)
  return finish(canvas, anisotropy, repeat)
}

export function createPavingTexture(size: number, anisotropy: number, repeat: number): Texture {
  const [canvas, context] = createCanvas(size)
  paintStone(context, size, [205, 209, 212], 4, 7, 23)
  const tiles = 4
  const tile = size / tiles
  const random = seededRandom(41)
  for (let row = 0; row < tiles; row += 1) {
    for (let column = 0; column < tiles; column += 1) {
      const tint = (random() - 0.5) * 0.05
      context.fillStyle = tint > 0 ? `rgba(255,255,255,${tint})` : `rgba(60,70,80,${-tint})`
      context.fillRect(column * tile, row * tile, tile, tile)
    }
  }
  context.strokeStyle = 'rgba(150,158,166,0.55)'
  context.lineWidth = Math.max(1.5, size / 512)
  for (let index = 0; index <= tiles; index += 1) {
    const position = index * tile
    context.beginPath()
    context.moveTo(position, 0)
    context.lineTo(position, size)
    context.moveTo(0, position)
    context.lineTo(size, position)
    context.stroke()
  }
  return finish(canvas, anisotropy, repeat)
}

export function createAtriumFloorTexture(size: number, anisotropy: number, radius: number): Texture {
  const [canvas, context] = createCanvas(size)
  paintStone(context, size, [236, 238, 240], 2.4, 4, 7)
  const scale = size / (radius * 2)
  const center = size / 2
  const ring = (meters: number, width: number, color: string) => {
    context.beginPath()
    context.strokeStyle = color
    context.lineWidth = width * scale
    context.arc(center, center, meters * scale, 0, Math.PI * 2)
    context.stroke()
  }
  context.fillStyle = 'rgba(176,186,196,0.32)'
  context.beginPath()
  context.arc(center, center, 6.5 * scale, 0, Math.PI * 2)
  context.arc(center, center, 6.05 * scale, 0, Math.PI * 2, true)
  context.fill()
  ring(9.4, 0.028, 'rgba(150,160,170,0.55)')
  ring(12.4, 0.028, 'rgba(150,160,170,0.5)')
  ring(14.6, 0.05, 'rgba(150,160,170,0.45)')
  context.strokeStyle = 'rgba(150,160,170,0.45)'
  context.lineWidth = 0.024 * scale
  for (let index = 0; index < 24; index += 1) {
    const angle = (index * Math.PI) / 12
    const inner = index % 2 === 0 ? 6.5 : 9.4
    context.beginPath()
    context.moveTo(center + Math.sin(angle) * inner * scale, center - Math.cos(angle) * inner * scale)
    context.lineTo(center + Math.sin(angle) * radius * scale, center - Math.cos(angle) * radius * scale)
    context.stroke()
  }
  return finish(canvas, anisotropy)
}

export function createPlanDiagramTexture(size: number, anisotropy: number): Texture {
  const [canvas, context] = createCanvas(size)
  context.fillStyle = '#f6f8fa'
  context.fillRect(0, 0, size, size)
  const center = size / 2
  const unit = size / 84
  const polygon = (inradius: number) => {
    const circum = inradius / Math.cos(Math.PI / 12)
    context.beginPath()
    for (let index = 0; index <= 12; index += 1) {
      const angle = Math.PI / 12 + (index * Math.PI) / 6
      const x = center + Math.sin(angle) * circum * unit
      const y = center - Math.cos(angle) * circum * unit
      if (index === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.closePath()
  }
  context.lineJoin = 'round'
  context.strokeStyle = '#195279'
  context.lineWidth = size / 220
  polygon(34)
  context.stroke()
  context.fillStyle = 'rgba(25,82,121,0.06)'
  polygon(15)
  context.fill()
  context.lineWidth = size / 300
  polygon(15)
  context.stroke()
  context.strokeStyle = 'rgba(25,82,121,0.5)'
  context.lineWidth = size / 520
  for (const degrees of [0, 60, 120, 240, 300]) {
    const angle = (degrees * Math.PI) / 180
    context.beginPath()
    context.moveTo(center + Math.sin(angle) * 15.6 * unit, center - Math.cos(angle) * 15.6 * unit)
    context.lineTo(center + Math.sin(angle) * 34 * unit, center - Math.cos(angle) * 34 * unit)
    context.stroke()
  }
  context.beginPath()
  context.moveTo(center - 4.5 * unit, center + 15.6 * unit)
  context.lineTo(center - 4.5 * unit, center + 34.8 * unit)
  context.moveTo(center + 4.5 * unit, center + 15.6 * unit)
  context.lineTo(center + 4.5 * unit, center + 34.8 * unit)
  context.stroke()
  context.fillStyle = '#16b5d8'
  context.beginPath()
  context.arc(center, center, 2.2 * unit, 0, Math.PI * 2)
  context.fill()
  context.strokeStyle = 'rgba(22,181,216,0.45)'
  context.lineWidth = size / 400
  context.beginPath()
  context.arc(center, center, 5.6 * unit, 0, Math.PI * 2)
  context.stroke()
  return finish(canvas, anisotropy)
}

export function createGridFloorTexture(size: number, anisotropy: number): Texture {
  const [canvas, context] = createCanvas(size)
  paintStone(context, size, [27, 36, 45], 2.5, 3, 31)
  const cells = 4
  const step = size / cells
  context.strokeStyle = 'rgba(79,216,255,0.32)'
  context.lineWidth = Math.max(1.5, size / 420)
  for (let index = 0; index <= cells; index += 1) {
    context.beginPath()
    context.moveTo(index * step, 0)
    context.lineTo(index * step, size)
    context.moveTo(0, index * step)
    context.lineTo(size, index * step)
    context.stroke()
  }
  return finish(canvas, anisotropy, 1)
}

export function createWoodTexture(size: number, anisotropy: number): Texture {
  const [canvas, context] = createCanvas(size)
  const random = seededRandom(57)
  const slats = 16
  const width = size / slats
  for (let slat = 0; slat < slats; slat += 1) {
    const tone = 0.9 + random() * 0.18
    const r = Math.round(168 * tone)
    const g = Math.round(112 * tone)
    const b = Math.round(70 * tone)
    context.fillStyle = `rgb(${r},${g},${b})`
    context.fillRect(slat * width, 0, width, size)
    for (let line = 0; line < 26; line += 1) {
      const x = slat * width + random() * width
      context.strokeStyle = `rgba(70,40,20,${0.05 + random() * 0.08})`
      context.lineWidth = 0.6 + random() * 1.4
      context.beginPath()
      context.moveTo(x, 0)
      context.bezierCurveTo(x + random() * 6 - 3, size * 0.33, x + random() * 6 - 3, size * 0.66, x + random() * 4 - 2, size)
      context.stroke()
    }
    context.fillStyle = 'rgba(40,22,10,0.55)'
    context.fillRect(slat * width, 0, Math.max(1.5, size / 512), size)
  }
  return finish(canvas, anisotropy, 1)
}

export function createScreenTexture(anisotropy: number): Texture {
  const [canvas, context] = createCanvas(256)
  const gradient = context.createLinearGradient(0, 0, 0, 256)
  gradient.addColorStop(0, '#13263a')
  gradient.addColorStop(0.55, '#0b1724')
  gradient.addColorStop(1, '#08111b')
  context.fillStyle = gradient
  context.fillRect(0, 0, 256, 256)
  const glow = context.createRadialGradient(128, 70, 10, 128, 70, 190)
  glow.addColorStop(0, 'rgba(70,170,230,0.22)')
  glow.addColorStop(1, 'rgba(70,170,230,0)')
  context.fillStyle = glow
  context.fillRect(0, 0, 256, 256)
  return finish(canvas, anisotropy)
}
