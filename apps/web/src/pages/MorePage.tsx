import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { getCities, type City } from '@/lib/api'

const LANGS = ['UA', 'RU', 'EN']

export default function MorePage() {
  const [cities, setCities] = useState<City[]>([])
  const [city, setCity] = useState('zhytomyr')
  const [lang, setLang] = useState('UA')

  useEffect(() => {
    getCities()
      .then(setCities)
      .catch(() => {})
  }, [])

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

        <p className="text-xs text-muted-foreground">
          Intercity trips, including trains, are planned from the Route tab. Pick another city as
          your destination and train options appear in the results.
        </p>
      </div>
    </div>
  )
}
