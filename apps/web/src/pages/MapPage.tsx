import { useEffect, useState } from 'react'
import { MapView } from '@/features/map/MapView'
import { getRoutes, getVehicles, type Route, type VehiclePosition } from '@/lib/api'
import { cn } from '@/lib/utils'

const CITY = 'zhytomyr'
const POLL_MS = 10000

export default function MapPage() {
  const [routes, setRoutes] = useState<Route[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [vehicles, setVehicles] = useState<VehiclePosition[]>([])

  useEffect(() => {
    getRoutes(CITY)
      .then(setRoutes)
      .catch(() => {})
  }, [])

  useEffect(() => {
    let active = true
    const tick = () =>
      getVehicles(CITY, selected)
        .then((feed) => active && setVehicles(feed.vehicles))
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
      <div className="absolute left-2 right-2 top-2 flex gap-1 overflow-x-auto rounded-md bg-white/90 p-2 shadow">
        {routes.map((r) => (
          <button
            key={r.id}
            onClick={() => toggle(r.shortName)}
            className={cn(
              'shrink-0 rounded-full border px-2 py-1 text-xs',
              selected.includes(r.shortName)
                ? 'bg-primary text-primary-foreground'
                : 'bg-background',
            )}
          >
            {r.shortName}
          </button>
        ))}
      </div>
      <div className="absolute bottom-2 right-2 rounded bg-white/90 px-2 py-1 text-xs shadow">
        {vehicles.length} vehicles
      </div>
    </div>
  )
}
