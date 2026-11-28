import { useMemo } from 'react'
import type { QualitySettings } from '../../lib/quality'
import { GeometryBatch } from '../architecture/batch'
import { BatchMeshes } from '../components/BatchMeshes'
import { AtriumFeatures } from './AtriumFeatures'
import { buildAtrium, buildGalleryRooms, buildHall, buildShell, buildSite } from './builders'
import { CentralInstallation } from './CentralInstallation'
import { EntranceDoors } from './EntranceDoors'
import { ExteriorBranding } from './ExteriorBranding'
import { GalleryPortals } from './GalleryPortals'
import { Galleries } from './galleries/Galleries'

export function Museum({ settings }: { settings: QualitySettings }) {
  const geometries = useMemo(() => {
    const batch = new GeometryBatch()
    buildSite(batch)
    buildShell(batch)
    buildHall(batch)
    buildAtrium(batch)
    buildGalleryRooms(batch)
    return batch.build()
  }, [])
  return (
    <>
      <BatchMeshes geometries={geometries} shadows={settings.shadows} />
      <ExteriorBranding />
      <EntranceDoors />
      <AtriumFeatures />
      <GalleryPortals />
      <CentralInstallation density={settings.installationDensity} pulses={settings.pulses} />
      <Galleries />
    </>
  )
}
