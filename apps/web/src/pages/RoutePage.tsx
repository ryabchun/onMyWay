import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDownUp, Clock3, Map as MapIcon, Settings2, User } from 'lucide-react'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { MapPicker } from '@/components/MapPicker'
import { PlaceSearch } from '@/components/PlaceSearch'
import { RouteOptions } from '@/components/RouteOptions'
import { getStops, planJourney, type Place, type Stop } from '@/lib/api'
import { useApp } from '@/store/app'
import { useJourney } from '@/store/journey'

function cityCenter(name: string, bbox: number[]): Place {
  const [minLng, minLat, maxLng, maxLat] = bbox
  return { name, lat: (minLat + maxLat) / 2, lng: (minLng + maxLng) / 2 }
}

export default function RoutePage() {
  const { cities, city, cityId, recents, prefs, setPrefs, addRecent, clearRecents, t } = useApp()
  const [stops, setStops] = useState<Stop[]>([])
  const [from, setFrom] = useState<Place | null>(null)
  const [to, setTo] = useState<Place | null>(null)
  const [picking, setPicking] = useState<'from' | 'to' | null>(null)
  const [sheet, setSheet] = useState<'options' | 'time' | null>(null)
  const [loading, setLoading] = useState(false)
  const { setResults } = useJourney()
  const navigate = useNavigate()

  const current = useMemo(() => cityCenter(t('currentLocation'), city.bbox), [city.bbox, t])

  useEffect(() => {
    setFrom(current)
  }, [current])

  useEffect(() => {
    setStops([])
    getStops(cityId)
      .then(setStops)
      .catch(() => {})
  }, [cityId])

  const toggleType = (type: (typeof prefs.types)[number]) =>
    setPrefs({
      ...prefs,
      types: prefs.types.includes(type)
        ? prefs.types.filter((item) => item !== type)
        : [...prefs.types, type],
    })

  const swap = () => {
    setFrom(to)
    setTo(from)
  }

  const find = async () => {
    if (!from || !to) return
    setLoading(true)
    try {
      const results = await planJourney(cityId, from, to, {
        mode: prefs.mode,
        modes: prefs.types,
        avoidChanges: prefs.avoidChanges,
        lowFloorOnly: prefs.lowFloorOnly,
        preferredLines: prefs.preferredLines,
        avoidedLines: prefs.avoidedLines,
        timeMode: prefs.timeMode,
        time: prefs.time,
      })
      addRecent(to)
      setResults(results)
      navigate('/results')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-full overflow-auto bg-muted/40">
      <div className="bg-brand px-4 pb-5 pt-4 text-brand-foreground">
        <div className="mx-auto flex w-full max-w-md items-center justify-between">
          <button className="rounded-full bg-white/10 px-3 py-1 text-sm">{city.name}</button>
          <User size={18} />
        </div>
        <div className="mx-auto mt-4 w-full max-w-md space-y-3">
          <h1 className="text-2xl font-semibold">{t('whereTo')}</h1>
          <div className="rounded-xl bg-background p-3 text-foreground shadow-lg">
            <div className="space-y-2">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <PlaceSearch
                    id="from"
                    label={t('from')}
                    stops={stops}
                    cityId={cityId}
                    cities={cities}
                    value={from}
                    bbox={city.bbox}
                    placeholder="Зупинка, адреса або місто"
                    onPick={setFrom}
                  />
                </div>
                <Button variant="outline" size="icon" onClick={() => setPicking('from')}>
                  <MapIcon size={16} />
                </Button>
              </div>
              <div className="flex justify-center">
                <Button variant="ghost" size="icon" onClick={swap}>
                  <ArrowDownUp size={16} />
                </Button>
              </div>
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <PlaceSearch
                    id="to"
                    label={t('to')}
                    stops={stops}
                    cityId={cityId}
                    cities={cities}
                    value={to}
                    bbox={city.bbox}
                    placeholder="Зупинка, адреса або місто"
                    onPick={setTo}
                  />
                </div>
                <Button variant="outline" size="icon" onClick={() => setPicking('to')}>
                  <MapIcon size={16} />
                </Button>
              </div>
            </div>
            <div className="mt-3 flex min-w-0 items-center justify-between gap-2">
              <Button variant="secondary" size="sm" onClick={() => setSheet('time')}>
                <Clock3 size={14} />
                {prefs.time === 'now' ? 'Зараз' : prefs.time}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setSheet('options')}>
                <Settings2 size={14} />
                {t('options')}
              </Button>
            </div>
          </div>
          <Button
            className="w-full bg-brand-action text-brand-action-foreground hover:bg-brand-action/90"
            disabled={!from || !to || loading}
            onClick={find}
          >
            {loading ? t('finding') : t('findRoute')}
          </Button>
        </div>
      </div>

      <div className="mx-auto max-w-md space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold">{t('history')}</div>
          {recents.length > 0 && (
            <button
              onClick={clearRecents}
              className="text-xs font-medium text-muted-foreground hover:text-destructive"
            >
              {t('clearHistory')}
            </button>
          )}
        </div>
        {recents.length === 0 && (
          <div className="text-sm text-muted-foreground">{t('noHistory')}</div>
        )}
        {recents.map((place) => (
          <Card key={`${place.name}-${place.lat}`} className="p-3">
            <button className="block w-full text-left" onClick={() => setTo(place)}>
              <div className="text-sm font-medium">{place.name}</div>
              <div className="text-xs text-muted-foreground">
                {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
              </div>
            </button>
          </Card>
        ))}
      </div>

      <BottomSheet
        open={sheet === 'options'}
        title={t('options')}
        onClose={() => setSheet(null)}
        footer={
          <Button
            className="w-full bg-brand-action text-brand-action-foreground hover:bg-brand-action/90"
            onClick={() => setSheet(null)}
          >
            Готово
          </Button>
        }
      >
        <RouteOptions
          mode={prefs.mode}
          types={prefs.types}
          modes={city.transportModes}
          plannerOptions={city.plannerOptions}
          avoidChanges={prefs.avoidChanges}
          lowFloorOnly={prefs.lowFloorOnly}
          onMode={(mode) => setPrefs({ ...prefs, mode })}
          onToggleType={toggleType}
          onAvoidChanges={(avoidChanges) => setPrefs({ ...prefs, avoidChanges })}
          onLowFloorOnly={(lowFloorOnly) => setPrefs({ ...prefs, lowFloorOnly })}
        />
      </BottomSheet>

      <BottomSheet
        open={sheet === 'time'}
        title={t('time')}
        onClose={() => setSheet(null)}
        footer={
          <Button
            className="w-full bg-brand-action text-brand-action-foreground hover:bg-brand-action/90"
            onClick={() => setSheet(null)}
          >
            Зберегти
          </Button>
        }
      >
        <div className="space-y-4">
          <SegmentedControl
            items={[
              { id: 'leave', label: 'Виїхати о' },
              { id: 'arrive', label: 'Прибути до' },
            ]}
            value={prefs.timeMode}
            onChange={(timeMode) => setPrefs({ ...prefs, timeMode })}
          />
          <input
            type="time"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            value={prefs.time === 'now' ? '' : prefs.time}
            onChange={(e) => setPrefs({ ...prefs, time: e.target.value || 'now' })}
          />
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setPrefs({ ...prefs, time: 'now' })}
          >
            Зараз
          </Button>
        </div>
      </BottomSheet>

      {picking && (
        <MapPicker
          center={[current.lng, current.lat]}
          onClose={() => setPicking(null)}
          onPick={(place) => {
            if (picking === 'from') setFrom(place)
            else setTo(place)
            setPicking(null)
          }}
        />
      )}
    </div>
  )
}
