import { useEffect, useMemo, useState } from 'react'
import { LineBadge } from '@/components/LineBadge'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { Card } from '@/components/ui/card'
import { SegmentedControl } from '@/components/ui/segmented-control'
import {
  getDepartures,
  getRouteDetail,
  getRoutes,
  getStops,
  type Departure,
  type Route,
  type RouteDetail,
  type Stop,
} from '@/lib/api'
import { useApp } from '@/store/app'

const etaLabel = (seconds: number) => (seconds < 60 ? 'now' : `${Math.round(seconds / 60)} min`)

type Mode = 'lines' | 'stops' | 'favorites'

export default function DeparturesPage() {
  const { city, cityId, lang } = useApp()
  const [mode, setMode] = useState<Mode>('lines')
  const [vehicleTab, setVehicleTab] = useState('')
  const [routes, setRoutes] = useState<Route[]>([])
  const [stops, setStops] = useState<Stop[]>([])
  const [query, setQuery] = useState('')
  const [stop, setStop] = useState<Stop | null>(null)
  const [departures, setDepartures] = useState<Departure[]>([])
  const [routeDetail, setRouteDetail] = useState<RouteDetail | null>(null)

  useEffect(() => {
    getRoutes(cityId)
      .then(setRoutes)
      .catch(() => {})
    getStops(cityId)
      .then(setStops)
      .catch(() => {})
  }, [cityId])

  useEffect(() => {
    setVehicleTab(city.transportModes[0]?.id ?? '')
  }, [city])

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return stops.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 10)
  }, [query, stops])

  const lineMatches = useMemo(() => {
    const q = query.trim().toLowerCase()
    return routes
      .filter((route) => !vehicleTab || route.type === vehicleTab)
      .filter((route) => !q || route.shortName.toLowerCase().includes(q))
  }, [query, routes, vehicleTab])

  useEffect(() => {
    if (!stop) return
    let active = true
    const tick = () =>
      getDepartures(stop.id)
        .then((items) => active && setDepartures(items))
        .catch(() => {})
    tick()
    const id = setInterval(tick, (city.polling?.departuresSeconds ?? 15) * 1000)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [city.polling?.departuresSeconds, stop])

  const openRoute = (route: Route) => {
    setRouteDetail({ ...route, stops: [], shape: [] })
    getRouteDetail(cityId, route.id)
      .then(setRouteDetail)
      .catch(() => {})
  }

  return (
    <div className="h-full overflow-auto bg-muted/40">
      <div className="bg-brand p-4 text-brand-foreground">
        <div className="mx-auto max-w-md space-y-3">
          <h1 className="text-xl font-semibold">{lang === 'UA' ? 'Розклад' : 'Schedules'}</h1>
          <input
            className="w-full rounded-lg bg-white px-3 py-2 text-sm text-foreground"
            placeholder={mode === 'lines' ? 'Пошук лінії' : 'Пошук зупинки'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <SegmentedControl
            items={[
              { id: 'lines', label: lang === 'UA' ? 'Лінії' : 'Lines' },
              { id: 'stops', label: lang === 'UA' ? 'Зупинки' : 'Stops' },
              { id: 'favorites', label: lang === 'UA' ? 'Обране' : 'Favorites' },
            ]}
            value={mode}
            onChange={setMode}
          />
        </div>
      </div>

      <div className="mx-auto max-w-md space-y-4 p-4">
        {mode === 'lines' && (
          <>
            <SegmentedControl
              items={[
                ...[...city.transportModes]
                  .sort((a, b) => a.order - b.order)
                  .map((item) => ({
                    id: item.id,
                    label: lang === 'UA' ? item.label : item.labelEn,
                  })),
              ]}
              value={vehicleTab}
              onChange={setVehicleTab}
            />
            <div className="grid grid-cols-5 gap-2">
              {lineMatches.map((route) => (
                <button
                  key={route.id}
                  className="rounded-md border bg-background px-2 py-2 text-sm font-semibold shadow-sm"
                  onClick={() => openRoute(route)}
                >
                  {route.shortName}
                </button>
              ))}
            </div>
          </>
        )}

        {mode === 'stops' && (
          <div className="space-y-2">
            {matches.map((item) => (
              <Card key={item.id} className="p-3">
                <button className="block w-full text-left text-sm" onClick={() => setStop(item)}>
                  {item.name}
                </button>
              </Card>
            ))}
          </div>
        )}

        {mode === 'favorites' && (
          <Card className="p-4 text-sm text-muted-foreground">
            {lang === 'UA'
              ? 'Обрані зупинки та лінії зʼявляться тут.'
              : 'Favorite stops and lines will appear here.'}
          </Card>
        )}

        {stop && (
          <section className="space-y-2">
            <button className="text-sm text-primary" onClick={() => setStop(null)}>
              {lang === 'UA' ? 'Змінити зупинку' : 'Change stop'}
            </button>
            <div className="text-base font-medium">{stop.name}</div>
            {departures.map((departure, index) => (
              <Card key={index} className="flex items-center justify-between p-3">
                <div className="flex items-center gap-3">
                  <LineBadge label={departure.routeShortName} className="h-8 min-w-10 text-xs" />
                  <span className="text-sm">{departure.headsign}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium">{etaLabel(departure.etaSeconds)}</div>
                  <div className="text-xs text-muted-foreground">
                    {departure.realtime ? 'live' : 'scheduled'}
                  </div>
                </div>
              </Card>
            ))}
          </section>
        )}
      </div>

      <BottomSheet
        open={!!routeDetail}
        title={routeDetail ? `${lang === 'UA' ? 'Лінія' : 'Line'} ${routeDetail.shortName}` : ''}
        onClose={() => setRouteDetail(null)}
      >
        {routeDetail && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <LineBadge
                label={routeDetail.shortName}
                type={routeDetail.type}
                color={routeDetail.color}
              />
              <div>
                <div className="font-semibold">{routeDetail.longName}</div>
                <div className="text-xs text-muted-foreground">{routeDetail.type}</div>
              </div>
            </div>
            <div className="space-y-2">
              {routeDetail.stops.map((item) => (
                <button
                  key={item.id}
                  className="block w-full rounded-lg border px-3 py-2 text-left text-sm"
                  onClick={() => {
                    setStop(item)
                    setRouteDetail(null)
                    setMode('stops')
                  }}
                >
                  {item.name}
                </button>
              ))}
              {routeDetail.stops.length === 0 && (
                <div className="text-sm text-muted-foreground">
                  {lang === 'UA' ? 'Завантажуємо зупинки...' : 'Loading stops...'}
                </div>
              )}
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  )
}
