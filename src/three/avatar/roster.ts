export type ClipSet = 'male' | 'female'
export type CharacterId = 'male-shirt' | 'female-pinstripe' | 'male-suit' | 'female-suit'

export interface Character {
  readonly id: CharacterId
  readonly model: string
  readonly clips: ClipSet
}

const BASE = `${import.meta.env.BASE_URL}avatars/`

export const CHARACTERS: readonly Character[] = [
  { id: 'male-shirt', model: `${BASE}business-male-06.glb`, clips: 'male' },
  { id: 'female-pinstripe', model: `${BASE}business-female-04.glb`, clips: 'female' },
  { id: 'male-suit', model: `${BASE}business-male-02.glb`, clips: 'male' },
  { id: 'female-suit', model: `${BASE}business-female-01.glb`, clips: 'female' },
]

export const CLIP_URLS: Readonly<Record<ClipSet, string>> = {
  male: `${BASE}clips-male.glb`,
  female: `${BASE}clips-female.glb`,
}

function hash(text: string): number {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index)
    value = Math.imul(value, 0x01000193)
  }
  return value >>> 0
}

export function characterFor(seed: string): Character {
  return CHARACTERS[hash(seed) % CHARACTERS.length]
}

export function characterById(id: string): Character | undefined {
  return CHARACTERS.find((character) => character.id === id)
}
