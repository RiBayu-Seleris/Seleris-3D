import { AutomaticDoor } from '../components/AutomaticDoor'
import { HALL, PORTAL } from '../architecture/plan'

export function EntranceDoors() {
  return (
    <AutomaticDoor
      position={[0, 0, HALL.end - 0.26]}
      rotationY={0}
      width={PORTAL.doorWidth}
      height={PORTAL.doorHeight}
      leaf="clearGlass"
      sensorRange={10}
    />
  )
}
