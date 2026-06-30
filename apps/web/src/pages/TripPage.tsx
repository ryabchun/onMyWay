import { useEffect, useMemo, useState } from 'react'
import { Footprints, Bus, TrainFront } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MapView } from '@/features/map/MapView'
import { getVehicles, type LatLng, type VehiclePosition } from '@/lib/api'
import { useJourney } from '@/store/journey'

const CITY = 'zhytomyr'
const POLL_MS = 10000
const mins = (s: number) => `${Math.round(s / 60)} min`

export default function TripPage() {
  const { selected } = useJourney()
  const [vehicles, setVehicles] = useState<VehiclePosition[]>([])

  const rideRoutes = useMemo(
    () =>
      selected
        ? selected.legs
            .filter((l) => l.mode !== 'walk' && l.routeShortName)
            .map((l) => l.routeShortName as string)
        : [],
    [selected],
  )

  const polyline = useMemo<LatLng[]>(
    () => (selected ? selected.legs.flatMap((l) => l.polyline) : []),
    [selected],
  )

  useEffect(() => {
    if (rideRoutes.length === 0) return
    let active = true
    const tick = () =>
      getVehicles(CITY, rideRoutes)
        .then((feed) => active && setVehicles(feed.vehicles))
        .catch(() => {})
    tick()
    const id = setInterval(tick, POLL_MS)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [rideRoutes])

  if (!selected) {
    return (
      <div className="grid h-full place-items-center text-sm text-muted-foreground">
        No trip selected.
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div className="h-1/2">
        <MapView vehicles={vehicles} route={polyline} />
      </div>
      <div className="flex-1 overflow-auto p-4">
        <div className="mb-2 text-base font-semibold">{mins(selected.durationSeconds)} total</div>
        <ol className="space-y-3">
          {selected.legs.map((leg, i) => (
            <li key={i} className="flex gap-3">
              <div className="mt-0.5 text-muted-foreground">
                {leg.mode === 'walk' ? (
                  <Footprints size={18} />
                ) : leg.mode === 'train' ? (
                  <TrainFront size={18} />
                ) : (
                  <Bus size={18} />
                )}
              </div>
              <div className="flex-1 text-sm">
                {leg.mode === 'walk' ? (
                  <div>Walk {mins(leg.durationSeconds)}</div>
                ) : leg.mode === 'train' ? (
                  <div className="space-y-1">
                    <div className="font-medium">Train {leg.trainNumber}</div>
                    <div className="text-muted-foreground">
                      {leg.from.name} until {leg.to.name}
                    </div>
                    {leg.deeplink && (
                      <a href={leg.deeplink} target="_blank" rel="noreferrer">
                        <Button size="sm" variant="outline">
                          Buy on UZ
                        </Button>
                      </a>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="font-medium">Line {leg.routeShortName}</div>
                    <div className="text-muted-foreground">
                      {leg.from.name} until {leg.to.name}
                    </div>
                    {leg.etaSeconds != null && (
                      <div className="text-xs text-primary">arriving in {mins(leg.etaSeconds)}</div>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
