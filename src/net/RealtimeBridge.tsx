import { useEffect } from 'react'
import { reframeIntent } from '../../shared/movement'
import { useExperience } from '../state/experience'
import { readWalkInput, type WalkAxes } from '../state/walkInput'
import { director } from '../three/camera/CameraDirector'
import type { StationId } from '../three/camera/SceneCameraConfig'
import { STATIONS } from '../three/camera/stations'
import { isWalkable, walkLevel } from '../three/camera/walkArea'
import { levelBase } from '../three/hq/plan'
import { localMotion } from '../three/avatar/localMotion'
import { guestName } from './guestName'
import { RealtimeConnection } from './RealtimeConnection'

const SEND_INTERVAL_MS = 66
const ZONE_CHECK_MS = 500
const RECONCILE_TOLERANCE = 2.5

function zoneOf(level: number): string {
  return `level-${level}`
}

function anchorFor(station: StationId): { id: StationId; level: number } | null {
  const config = STATIONS[station]
  if (!config || station.startsWith('exterior')) return null
  const level = walkLevel(config.position[1])
  return isWalkable(config.position[0], config.position[2], level) ? { id: station, level } : null
}

export default function RealtimeBridge({ url }: { url: string }) {
  useEffect(() => {
    const language = useExperience.getState().language
    const connection = new RealtimeConnection(url, guestName(language), (ack) => director.reconcile(ack.x, ack.z, RECONCILE_TOLERANCE))
    const axes: WalkAxes = { forward: 0, strafe: 0, turn: 0, pitch: 0, sprint: false }
    let wasConnected = false

    const warpToStation = () => {
      const state = useExperience.getState()
      if (state.walking || state.destination) return
      const anchor = anchorFor(state.station)
      if (anchor && zoneOf(anchor.level) === zoneOf(walkLevel(director.position.y))) connection.sendWarp(anchor.id)
    }

    const zoneTimer = window.setInterval(() => {
      const state = useExperience.getState()
      if (state.phase !== 'atrium' || director.locked) return
      const level = walkLevel(director.position.y)
      connection.enterZone(zoneOf(level), levelBase(level))
      if (connection.connected && !wasConnected) warpToStation()
      wasConnected = connection.connected
    }, ZONE_CHECK_MS)

    const sendTimer = window.setInterval(() => {
      if (!connection.connected || !director.walking) return
      readWalkInput(axes)
      const halted = director.blocked
      const look = localMotion.ready ? localMotion.look : director.yaw
      const input = reframeIntent(halted ? 0 : axes.forward, halted ? 0 : axes.strafe, director.yaw, look)
      connection.sendMove({
        forward: input.forward,
        strafe: input.strafe,
        yaw: look,
        sprint: axes.sprint,
        facing: localMotion.ready ? localMotion.facing : director.yaw,
      })
    }, SEND_INTERVAL_MS)

    const unsubscribe = useExperience.subscribe((state, previous) => {
      if (state.station !== previous.station || (previous.destination && !state.destination)) warpToStation()
    })

    return () => {
      window.clearInterval(zoneTimer)
      window.clearInterval(sendTimer)
      unsubscribe()
      void connection.close()
    }
  }, [url])

  return null
}
