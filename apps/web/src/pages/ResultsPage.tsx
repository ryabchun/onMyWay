import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Footprints, TrainFront } from 'lucide-react'
import { LineBadge } from '@/components/LineBadge'
import { Card } from '@/components/ui/card'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useApp } from '@/store/app'
import { useJourney } from '@/store/journey'
import type { Itinerary } from '@/lib/api'

type SortBy = 'fast' | 'transfers'

const mins = (s: number) => `${Math.round(s / 60)} min`
const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

function Legs({ itinerary }: { itinerary: Itinerary }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {itinerary.legs.map((leg, i) => (
        <span
          key={i}
          className="flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium"
        >
          {leg.mode === 'walk' ? (
            <Footprints size={12} className="text-muted-foreground" />
          ) : leg.mode === 'train' ? (
            <span className="flex items-center gap-1 text-primary">
              <TrainFront size={12} />
              {leg.trainNumber}
            </span>
          ) : leg.routeShortName ? (
            <LineBadge label={leg.routeShortName} type={leg.mode} className="h-6 min-w-8 text-xs" />
          ) : (
            <span>{leg.mode}</span>
          )}
        </span>
      ))}
    </div>
  )
}

export default function ResultsPage() {
  const { results, setSelected } = useJourney()
  const { lang } = useApp()
  const navigate = useNavigate()
  const [sortBy, setSortBy] = useState<SortBy>('fast')
  const [hideSlow, setHideSlow] = useState(false)

  const fastest = useMemo(
    () => (results.length ? Math.min(...results.map((it) => it.durationSeconds)) : 0),
    [results],
  )

  const visible = useMemo(() => {
    let list = results
    if (hideSlow && fastest > 0) {
      list = list.filter((it) => it.durationSeconds <= fastest * 1.4)
    }
    return [...list].sort((a, b) =>
      sortBy === 'fast'
        ? a.durationSeconds - b.durationSeconds
        : a.transfers - b.transfers || a.durationSeconds - b.durationSeconds,
    )
  }, [results, sortBy, hideSlow, fastest])

  if (results.length === 0) {
    return (
      <div className="grid h-full place-items-center p-6 text-center text-sm text-muted-foreground">
        {lang === 'UA' ? 'Маршрут ще не побудований.' : 'No route yet. Plan one on the Route tab.'}
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto max-w-md space-y-3 p-4">
        <h1 className="text-xl font-semibold">{lang === 'UA' ? 'Варіанти' : 'Options'}</h1>

        {results.length > 1 && (
          <div className="space-y-2">
            <SegmentedControl
              items={[
                { id: 'fast', label: lang === 'UA' ? 'Найшвидше' : 'Fastest' },
                { id: 'transfers', label: lang === 'UA' ? 'Менше пересадок' : 'Fewer transfers' },
              ]}
              value={sortBy}
              onChange={(id) => setSortBy(id as SortBy)}
            />
            <button
              onClick={() => setHideSlow((v) => !v)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                hideSlow
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-background text-muted-foreground'
              }`}
            >
              {lang === 'UA' ? 'Приховати повільні' : 'Hide slow options'}
            </button>
          </div>
        )}

        {visible.map((it, i) => (
          <Card
            key={i}
            onClick={() => {
              setSelected(it)
              navigate('/trip')
            }}
            className="cursor-pointer p-4 transition-colors hover:bg-accent"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-lg font-semibold">{mins(it.durationSeconds)}</div>
                <div className="text-xs text-muted-foreground">
                  {hhmm(it.departAt)} - {hhmm(it.arriveAt)} - {it.transfers}{' '}
                  {lang === 'UA' ? 'перес.' : `transfer${it.transfers === 1 ? '' : 's'}`}
                </div>
              </div>
              <div className="rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                {it.legs.some((leg) => leg.etaSeconds != null)
                  ? lang === 'UA'
                    ? 'live'
                    : 'live'
                  : lang === 'UA'
                    ? 'розклад'
                    : 'scheduled'}
              </div>
              <ChevronRight size={18} className="text-muted-foreground" />
            </div>
            <div className="mt-3">
              <Legs itinerary={it} />
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
