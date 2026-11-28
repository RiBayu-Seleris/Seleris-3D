import { createContext, useContext } from 'react'
import type { MaterialLibrary } from './presets'

export const MaterialsContext = createContext<MaterialLibrary | null>(null)

export function useMaterials(): MaterialLibrary {
  const library = useContext(MaterialsContext)
  if (!library) throw new Error('MaterialsContext is missing')
  return library
}
