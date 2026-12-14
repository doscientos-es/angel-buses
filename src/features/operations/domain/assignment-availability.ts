import type { Driver, Resources, Service, Trip, Vehicle } from './operations'

type TimeWindow = Pick<Trip, 'departure' | 'arrival'>

export type AssignmentClash = {
  reference: string
  customer: string
  date: string
  vehicle: Vehicle | undefined
  driver: Driver | undefined
  reserved: TimeWindow | null
  overlap: TimeWindow | null
}

export type AssignmentAvailability = {
  vehicle: Vehicle | undefined
  driver: Driver | undefined
  capacity: { vehicle: Vehicle; passengers: number; missing: number } | null
  clashes: AssignmentClash[]
}

const clockTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/u

function validWindow(trip: Trip): TimeWindow | null {
  const { departure, arrival } = trip
  return clockTime.test(departure) && clockTime.test(arrival) && departure < arrival
    ? { departure, arrival }
    : null
}

/** Shares the existing assignment rule; reporting adds every matching resource and service. */
export function assignmentAvailability(
  target: Service,
  services: Service[],
  vehicleId: string,
  driverId: string,
  resources: Resources,
): AssignmentAvailability {
  const vehicle = resources.vehicles.find((item) => item.id === vehicleId)
  const driver = resources.drivers.find((item) => item.id === driverId)
  const passengers = target.trip.passengers
  const capacity =
    vehicle && vehicle.seats < passengers
      ? { vehicle, passengers, missing: passengers - vehicle.seats }
      : null
  const requested = validWindow(target.trip)
  const clashes: AssignmentClash[] = []

  for (const service of services) {
    if (
      service.reference === target.reference ||
      (service.stage !== 'assigned' && service.stage !== 'published') ||
      service.trip.date !== target.trip.date ||
      !(
        service.trip.departure < target.trip.arrival && service.trip.arrival > target.trip.departure
      )
    )
      continue

    const busyVehicle = service.vehicleId === vehicle?.id ? vehicle : undefined
    const busyDriver = service.driverId === driver?.id ? driver : undefined
    if (!busyVehicle && !busyDriver) continue

    const reserved = validWindow(service.trip)
    clashes.push({
      reference: service.reference,
      customer: service.customer,
      date: service.trip.date,
      vehicle: busyVehicle,
      driver: busyDriver,
      reserved,
      overlap:
        requested && reserved
          ? {
              departure:
                reserved.departure > requested.departure ? reserved.departure : requested.departure,
              arrival: reserved.arrival < requested.arrival ? reserved.arrival : requested.arrival,
            }
          : null,
    })
  }
  return { vehicle, driver, capacity, clashes }
}
