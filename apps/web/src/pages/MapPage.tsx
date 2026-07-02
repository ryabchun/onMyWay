import { useEffect, useMemo, useState } from 'react'
import { LineBadge } from '@/components/LineBadge'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { Button } from '@/components/ui/button'
import { MapView } from '@/features/map/MapView'
import {
  getDepartures,
  getRouteDetail,
  getRoutes,
  getStops,
  getVehicles,
  type Departure,
  type Route,
  type RouteDetail,
  type Stop,
  type VehicleFeed,
  type VehiclePosition,
} from '@/lib/api'
import { cn } from '@/lib/utils'
import { useApp } from '@/store/app'

type Selection =
  | { kind: 'vehicle'; vehicle: VehiclePosition }
  | { kind: 'stop'; stop: Stop; departures: Departure[] }
  | { kind: 'route'; route: RouteDetail | Route }
  | null

export default function MapPage() {
  const { city, cityId, t } = useApp()
  const [routes, setRoutes] = useState<Route[]>([])
  const [stops, setStops] = useState<Stop[]>([])
  const [selectedRoutes, setSelectedRoutes] = useState<string[]>([])
  const [vehicles, setVehicles] = useState<VehiclePosition[]>([])
  const [freshness, setFreshness] = useState<VehicleFeed['freshness'] | null>(null)
  const [query, setQuery] = useState('')
  const [selection, setSelection] = useState<Selection>(null)

  const center = useMemo<[number, number]>(() => {
    const [minLng, minLat, maxLng, maxLat] = city.bbox
    return [(minLng + maxLng) / 2, (minLat + maxLat) / 2]
  }, [city.bbox])

  useEffect(() => {
    setRoutes([])
    setStops([])
    getRoutes(cityId)
      .then(setRoutes)
      .catch(() => {})
    getStops(cityId)
      .then(setStops)
      .catch(() => {})
  }, [cityId])

  useEffect(() => {
    let active = true
    const tick = () =>
      getVehicles(cityId, selectedRoutes)
        .then((feed) => {
          if (!active) return
          setVehicles(feed.vehicles)
          setFreshness(feed.freshness)
        })
        .catch(() => {})
    tick()
    const id = setInterval(tick, (city.polling?.mapSeconds ?? 10) * 1000)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [city.polling?.mapSeconds, cityId, selectedRoutes])

  const visibleRoutes = routes.filter((route) =>
    route.shortName.toLowerCase().includes(query.trim().toLowerCase()),
  )

  const toggle = (short: string) =>
    setSelectedRoutes((prev) =>
      prev.includes(short) ? prev.filter((item) => item !== short) : [...prev, short],
    )

  const openRoute = async (route: Route) => {
    setSelection({ kind: 'route', route })
    getRouteDetail(cityId, route.id)
      .then((detail) => setSelection({ kind: 'route', route: detail }))
      .catch(() => {})
  }

  const openStop = async (stop: Stop) => {
    setSelection({ kind: 'stop', stop, departures: [] })
    getDepartures(stop.id)
      .then((departures) => setSelection({ kind: 'stop', stop, departures }))
      .catch(() => {})
  }

  return (
    <div className="relative h-full">
      <MapView
        vehicles={vehicles}
        stops={stops}
        center={center}
        onVehicle={(vehicle) => setSelection({ kind: 'vehicle', vehicle })}
        onStop={openStop}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 space-y-2 p-2">
        <input
          className="pointer-events-auto w-full rounded-xl border bg-background/95 px-3 py-2 text-sm shadow-sm"
          placeholder="Пошук лінії"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="pointer-events-auto flex gap-1 overflow-x-auto rounded-xl border bg-background/95 p-2 shadow-sm">
          {visibleRoutes.map((route) => (
            <button
              key={route.id}
              onClick={() => toggle(route.shortName)}
              onDoubleClick={() => openRoute(route)}
              className={cn(
                'shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                selectedRoutes.includes(route.shortName)
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-background text-muted-foreground',
              )}
            >
              {route.shortName}
            </button>
          ))}
        </div>
      </div>

      <div className="absolute bottom-2 right-2 rounded-md border bg-background/95 px-2.5 py-1 text-xs shadow-sm">
        <span className="font-medium">{vehicles.length}</span> vehicles
        {freshness && (
          <span className={cn('ml-1', freshness.stale ? 'text-destructive' : 'text-primary')}>
            - {freshness.stale ? t('stale') : t('live')} - {freshness.ageSeconds}s
          </span>
        )}
      </div>

      <BottomSheet
        open={!!selection}
        title={selection?.kind ?? ''}
        onClose={() => setSelection(null)}
      >
        {selection?.kind === 'vehicle' && (
          <div className="space-y-3">
            <LineBadge label={selection.vehicle.routeShortName} />
            <div>
              <div className="text-lg font-semibold">{selection.vehicle.govNumber}</div>
              <div className="text-sm text-muted-foreground">
                {Math.round(selection.vehicle.speed)} km/h
              </div>
            </div>
          </div>
        )}

        {selection?.kind === 'stop' && (
          <div className="space-y-3">
            <div>
              <div className="text-lg font-semibold">{selection.stop.name}</div>
              <div className="text-xs text-muted-foreground">Найближчі відправлення</div>
            </div>
            {selection.departures.map((departure, index) => (
              <div key={index} className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-2">
                  <LineBadge label={departure.routeShortName} className="h-7 min-w-9 text-xs" />
                  <span className="text-sm">{departure.headsign}</span>
                </div>
                <span className="text-sm font-semibold">
                  {departure.etaSeconds < 60
                    ? 'now'
                    : `${Math.round(departure.etaSeconds / 60)} min`}
                </span>
              </div>
            ))}
          </div>
        )}

        {selection?.kind === 'route' && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <LineBadge
                label={selection.route.shortName}
                type={selection.route.type}
                color={selection.route.color}
              />
              <div>
                <div className="font-semibold">{selection.route.longName}</div>
                <div className="text-xs text-muted-foreground">{selection.route.type}</div>
              </div>
            </div>
            {'stops' in selection.route && selection.route.stops.length > 0 && (
              <div className="space-y-2">
                {selection.route.stops.slice(0, 12).map((stop) => (
                  <button
                    key={stop.id}
                    className="block w-full rounded-lg border px-3 py-2 text-left text-sm"
                    onClick={() => openStop(stop)}
                  >
                    {stop.name}
                  </button>
                ))}
              </div>
            )}
            <Button
              variant="outline"
              className="w-full"
              onClick={() => toggle(selection.route.shortName)}
            >
              Фільтрувати цю лінію
            </Button>
          </div>
        )}
      </BottomSheet>
    </div>
  )
}
