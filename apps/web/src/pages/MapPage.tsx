import { useEffect, useState } from 'react'
import { MapView } from '@/features/map/MapView'
import {
  getRoutes,
  getVehicles,
  type Route,
  type VehicleFeed,
  type VehiclePosition,
} from '@/lib/api'
import { cn } from '@/lib/utils'

const CITY = 'zhytomyr'
const POLL_MS = 10000

export default function MapPage() {
  const [routes, setRoutes] = useState<Route[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [vehicles, setVehicles] = useState<VehiclePosition[]>([])
  const [freshness, setFreshness] = useState<VehicleFeed['freshness'] | null>(null)

  useEffect(() => {
    getRoutes(CITY)
      .then(setRoutes)
      .catch(() => {})
  }, [])

  useEffect(() => {
    let active = true
    const tick = () =>
      getVehicles(CITY, selected)
        .then((feed) => {
          if (!active) return
          setVehicles(feed.vehicles)
          setFreshness(feed.freshness)
        })
        .catch(() => {})
    tick()
    const id = setInterval(tick, POLL_MS)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [selected])

  const toggle = (short: string) =>
    setSelected((prev) =>
      prev.includes(short) ? prev.filter((s) => s !== short) : [...prev, short],
    )

  return (
    <div className="relative h-full">
      <MapView vehicles={vehicles} />

      <div className="pointer-events-none absolute inset-x-0 top-0 p-2">
        <div className="pointer-events-auto flex gap-1 overflow-x-auto rounded-lg border bg-background/95 p-2 shadow-sm">
          {routes.map((r) => (
            <button
              key={r.id}
              onClick={() => toggle(r.shortName)}
              className={cn(
                'shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                selected.includes(r.shortName)
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'text-muted-foreground',
              )}
            >
              {r.shortName}
            </button>
          ))}
        </div>
      </div>

      <div className="absolute bottom-2 right-2 rounded-md border bg-background/95 px-2.5 py-1 text-xs shadow-sm">
        <span className="font-medium">{vehicles.length}</span> vehicles
        {freshness && (
          <span className={cn('ml-1', freshness.stale ? 'text-destructive' : 'text-primary')}>
            · {freshness.stale ? 'stale' : 'live'}
          </span>
        )}
      </div>
    </div>
  )
}
