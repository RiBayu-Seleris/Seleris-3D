export const elevatorDoors = { target: 1 }

export function setElevatorDoors(open: boolean): void {
  elevatorDoors.target = open ? 1 : 0
}
