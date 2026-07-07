import { useEffect, useMemo, useState } from 'react'
import { Bus, Footprints, TrainFront } from 'lucide-react'
import { LineBadge } from '@/components/LineBadge'
import { Button } from '@/components/ui/button'
import { MapView } from '@/features/map/MapView'
import { getVehicles, type LatLng, type VehiclePosition } from '@/lib/api'
import { useApp } from '@/store/app'
import { useJourney } from '@/store/journey'

const mins = (s: number) => `${Math.round(s / 60)} min`

function cityCenter(bbox: number[]): [number, number] {
  const [minLng, minLat, maxLng, maxLat] = bbox
  return [(minLng + maxLng) / 2, (minLat + maxLat) / 2]
}

export default function TripPage() {
  const { city, cityId, lang } = useApp()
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

  const center = useMemo<[number, number]>(() => cityCenter(city.bbox), [city.bbox])

  useEffect(() => {
    if (rideRoutes.length === 0) return
    let active = true
    const tick = () =>
      getVehicles(cityId, rideRoutes)
        .then((feed) => active && setVehicles(feed.vehicles))
        .catch(() => {})
    tick()
    const id = setInterval(tick, (city.polling?.tripSeconds ?? 10) * 1000)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [city.polling?.tripSeconds, cityId, rideRoutes])

  if (!selected) {
    return (
      <div className="grid h-full place-items-center text-sm text-muted-foreground">
        {lang === 'UA' ? 'Поїздку не вибрано.' : 'No trip selected.'}
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div className="h-1/2">
        <MapView vehicles={vehicles} route={polyline} center={center} />
      </div>
      <div className="flex-1 overflow-auto p-4">
        <div className="mb-1 text-xs font-medium uppercase text-muted-foreground">
          {lang === 'UA' ? 'Деталі поїздки' : 'Trip details'}
        </div>
        <div className="mb-4 text-xl font-semibold">{mins(selected.durationSeconds)}</div>
        <ol className="space-y-4">
          {selected.legs.map((leg, i) => (
            <li key={i} className="grid grid-cols-[28px_1fr] gap-3">
              <div className="flex flex-col items-center">
                {leg.mode === 'walk' ? (
                  <Footprints size={18} className="text-muted-foreground" />
                ) : leg.mode === 'train' ? (
                  <TrainFront size={18} className="text-muted-foreground" />
                ) : (
                  <Bus size={18} className="text-muted-foreground" />
                )}
                {i < selected.legs.length - 1 && (
                  <div className="mt-2 h-full min-h-10 w-px bg-border" />
                )}
              </div>
              <div className="flex-1 text-sm">
                {leg.mode === 'walk' ? (
                  <div className="rounded-lg border p-3">
                    <div className="font-medium">{lang === 'UA' ? 'Пішки' : 'Walk'}</div>
                    <div className="text-muted-foreground">{mins(leg.durationSeconds)}</div>
                    <div className="mt-2 text-xs text-muted-foreground">
                      {leg.from.name} - {leg.to.name}
                    </div>
                  </div>
                ) : leg.mode === 'train' ? (
                  <div className="space-y-2 rounded-lg border p-3">
                    <div className="flex items-center gap-2">
                      <LineBadge label={leg.trainNumber ?? 'UZ'} type="train" />
                      <div className="font-medium">{lang === 'UA' ? 'Потяг' : 'Train'}</div>
                    </div>
                    <div className="text-muted-foreground">
                      {leg.from.name} - {leg.to.name}
                    </div>
                    {leg.deeplink && (
                      <a href={leg.deeplink} target="_blank" rel="noreferrer">
                        <Button size="sm" variant="outline">
                          {lang === 'UA' ? 'Купити в УЗ' : 'Buy on UZ'}
                        </Button>
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="rounded-lg border p-3">
                    <div className="flex items-center gap-2">
                      <LineBadge label={leg.routeShortName ?? leg.mode} type={leg.mode} />
                      <div className="font-medium">{lang === 'UA' ? 'Лінія' : 'Line'}</div>
                    </div>
                    <div className="text-muted-foreground">
                      {leg.from.name} - {leg.to.name}
                    </div>
                    {leg.etaSeconds != null && (
                      <div className="mt-2 text-xs font-medium text-primary">
                        {lang === 'UA' ? 'прибуде за' : 'arriving in'} {mins(leg.etaSeconds)}
                      </div>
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
