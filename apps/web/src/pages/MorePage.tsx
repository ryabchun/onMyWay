import { useEffect, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { getCities, getUz, type City, type UzTrain } from '@/lib/api'

const LANGS = ['UA', 'RU', 'EN']
const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export default function MorePage() {
  const [cities, setCities] = useState<City[]>([])
  const [city, setCity] = useState('zhytomyr')
  const [lang, setLang] = useState('UA')
  const [from, setFrom] = useState('Zhytomyr')
  const [to, setTo] = useState('Kyiv')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [trains, setTrains] = useState<UzTrain[]>([])

  useEffect(() => {
    getCities()
      .then(setCities)
      .catch(() => {})
  }, [])

  const search = async () => {
    try {
      setTrains(await getUz(from, to, date))
    } catch {
      setTrains([])
    }
  }

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto max-w-md space-y-5 p-4">
        <h1 className="text-xl font-semibold">More</h1>

        <section>
          <div className="mb-2 text-sm font-medium text-muted-foreground">City</div>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <button
                key={c.id}
                onClick={() => setCity(c.id)}
                className={cn(
                  'rounded-full border px-3 py-1 text-sm',
                  city === c.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'text-muted-foreground',
                )}
              >
                {c.name}
                {!c.hasLive && <span className="ml-1 text-xs opacity-70">soon</span>}
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-2 text-sm font-medium text-muted-foreground">Language</div>
          <div className="flex gap-2">
            {LANGS.map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={cn(
                  'rounded-md border px-3 py-1 text-sm',
                  lang === l ? 'border-primary text-primary' : 'text-muted-foreground',
                )}
              >
                {l}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <div className="text-sm font-medium text-muted-foreground">Trains (Ukrzaliznytsia)</div>
          <div className="grid grid-cols-2 gap-2">
            <input
              className="rounded-md border px-3 py-2 text-sm"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              placeholder="From"
            />
            <input
              className="rounded-md border px-3 py-2 text-sm"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="To"
            />
          </div>
          <input
            type="date"
            className="w-full rounded-md border px-3 py-2 text-sm"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <Button className="w-full" onClick={search}>
            Search trains
          </Button>
          {trains.map((t, i) => (
            <Card key={i} className="flex items-center justify-between p-3">
              <div>
                <div className="text-sm font-medium">Train {t.trainNumber}</div>
                <div className="text-xs text-muted-foreground">
                  {hhmm(t.departAt)} - {hhmm(t.arriveAt)}
                </div>
              </div>
              <a href={t.deeplink} target="_blank" rel="noreferrer">
                <Button size="sm" variant="outline">
                  Buy on UZ
                </Button>
              </a>
            </Card>
          ))}
        </section>
      </div>
    </div>
  )
}
