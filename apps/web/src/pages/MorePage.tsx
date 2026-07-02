import { useState } from 'react'
import { ChevronRight, User } from 'lucide-react'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { Card } from '@/components/ui/card'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'
import { useApp, type Lang } from '@/store/app'

export default function MorePage() {
  const { cities, city, cityId, lang, profile, darkMode, setCityId, setLang, setDarkMode, t } =
    useApp()
  const [citySheet, setCitySheet] = useState(false)
  const [cityQuery, setCityQuery] = useState('')
  const visibleCities = cities.filter((item) =>
    item.name.toLowerCase().includes(cityQuery.trim().toLowerCase()),
  )

  return (
    <div className="h-full overflow-auto bg-muted/40">
      <div className="mx-auto max-w-md space-y-5 p-4">
        <h1 className="text-xl font-semibold">{t('more')}</h1>

        <Card className="p-4">
          <button
            className="flex w-full items-center justify-between gap-3"
            onClick={() => setCitySheet(true)}
          >
            <div className="text-left">
              <div className="text-xs text-muted-foreground">{t('city')}</div>
              <div className="font-semibold">{city.name}</div>
            </div>
            <ChevronRight size={18} className="text-muted-foreground" />
          </button>
        </Card>

        <section className="space-y-2">
          <div className="text-sm font-semibold">{lang === 'UA' ? 'Профіль' : 'Profile'}</div>
          <Card className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary">
                <User size={18} />
              </div>
              <div>
                <div className="font-medium">{profile.email}</div>
                <div className="text-xs text-muted-foreground">{profile.displayName}</div>
              </div>
            </div>
            <ChevronRight size={18} className="text-muted-foreground" />
          </Card>
        </section>

        <section className="space-y-2">
          <div className="text-sm font-semibold">{t('language')}</div>
          <SegmentedControl
            items={[
              { id: 'UA', label: 'UA' },
              { id: 'EN', label: 'EN' },
            ]}
            value={lang}
            onChange={(value) => setLang(value as Lang)}
          />
        </section>

        <section className="space-y-2">
          <div className="text-sm font-semibold">{lang === 'UA' ? 'Вигляд' : 'Appearance'}</div>
          <Card className="flex items-center justify-between p-4 text-sm">
            <span>Dark Mode</span>
            <input
              type="checkbox"
              checked={darkMode}
              onChange={(event) => setDarkMode(event.target.checked)}
            />
          </Card>
        </section>
      </div>

      <BottomSheet open={citySheet} title={t('city')} onClose={() => setCitySheet(false)}>
        <div className="space-y-2">
          <input
            className="mb-2 w-full rounded-lg border bg-background px-3 py-2 text-sm"
            placeholder={lang === 'UA' ? 'Пошук міста' : 'Search city'}
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
          />
          {visibleCities.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setCityId(item.id)
                setCitySheet(false)
              }}
              className={cn(
                'flex w-full items-center justify-between rounded-lg border px-3 py-3 text-left',
                cityId === item.id ? 'border-primary bg-primary/10 text-primary' : 'bg-background',
              )}
            >
              <div>
                <div className="font-medium">{item.name}</div>
                <div className="text-xs text-muted-foreground">
                  {item.hasLive ? 'live' : 'soon'} - {item.adapter}
                </div>
              </div>
              {item.hasRouting && <span className="text-xs text-muted-foreground">routes</span>}
            </button>
          ))}
        </div>
      </BottomSheet>
    </div>
  )
}
