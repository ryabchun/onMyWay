import { useEffect, useMemo, useState } from 'react'
import { Card } from '@/components/ui/card'
import { getDepartures, getStops, type Departure, type Stop } from '@/lib/api'

const CITY = 'zhytomyr'
const POLL_MS = 15000
const etaLabel = (s: number) => (s < 60 ? 'now' : `${Math.round(s / 60)} min`)

export default function DeparturesPage() {
  const [stops, setStops] = useState<Stop[]>([])
  const [query, setQuery] = useState('')
  const [stop, setStop] = useState<Stop | null>(null)
  const [departures, setDepartures] = useState<Departure[]>([])

  useEffect(() => {
    getStops(CITY)
      .then(setStops)
      .catch(() => {})
  }, [])

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return stops.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 8)
  }, [query, stops])

  useEffect(() => {
    if (!stop) return
    let active = true
    const tick = () =>
      getDepartures(stop.id)
        .then((d) => active && setDepartures(d))
        .catch(() => {})
    tick()
    const id = setInterval(tick, POLL_MS)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [stop])

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto max-w-md space-y-3 p-4">
        <h1 className="text-xl font-semibold">Departures</h1>

        {!stop && (
          <div className="relative">
            <input
              className="w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Search stop"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {matches.length > 0 && (
              <ul className="mt-1 overflow-hidden rounded-md border">
                {matches.map((s) => (
                  <li key={s.id}>
                    <button
                      className="block w-full px-3 py-2 text-left text-sm hover:bg-accent"
                      onClick={() => setStop(s)}
                    >
                      {s.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {stop && (
          <>
            <button
              className="text-sm text-primary"
              onClick={() => {
                setStop(null)
                setQuery('')
              }}
            >
              Change stop
            </button>
            <div className="text-base font-medium">{stop.name}</div>
            <div className="space-y-2">
              {departures.map((d, i) => (
                <Card key={i} className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-3">
                    <span className="min-w-9 rounded-md bg-primary px-2 py-1 text-center text-sm font-semibold text-primary-foreground">
                      {d.routeShortName}
                    </span>
                    <span className="text-sm">{d.headsign}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">{etaLabel(d.etaSeconds)}</div>
                    <div className="text-xs text-muted-foreground">
                      {d.realtime ? 'live' : 'scheduled'}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
