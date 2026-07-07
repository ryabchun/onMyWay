import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  getCities,
  getClientConfig,
  getPreferences,
  getProfile,
  updatePreferences,
  type City,
  type ClientConfig,
  type Place,
  type RouteMode,
  type TransportMode,
  type UserPreferences,
  type UserProfile,
} from '@/lib/api'

export type Lang = 'UA' | 'EN'

export interface PlannerPrefs {
  mode: RouteMode
  types: string[]
  avoidChanges: boolean
  lowFloorOnly: boolean
  preferredLines: string[]
  avoidedLines: string[]
  timeMode: 'leave' | 'arrive'
  time: string
}

interface AppState {
  cities: City[]
  city: City
  cityId: string
  lang: Lang
  config: ClientConfig
  profile: UserProfile
  recents: Place[]
  prefs: PlannerPrefs
  darkMode: boolean
  setCityId: (id: string) => void
  setLang: (lang: Lang) => void
  setDarkMode: (enabled: boolean) => void
  addRecent: (place: Place) => void
  clearRecents: () => void
  setPrefs: (prefs: PlannerPrefs) => void
  t: (key: keyof typeof COPY.UA) => string
}

const FALLBACK_CITY: City = {
  id: 'zhytomyr',
  name: 'Zhytomyr',
  bbox: [28.55, 50.2, 28.75, 50.3],
  hasLive: true,
  hasRouting: true,
  adapter: 'dozor',
  currency: 'UAH',
  transportModes: [
    {
      id: 'tram',
      label: 'Трамваї',
      labelEn: 'Trams',
      icon: 'tram',
      order: 1,
      defaultEnabled: true,
    },
    {
      id: 'trolleybus',
      label: 'Тролейбуси',
      labelEn: 'Trolleybuses',
      icon: 'trolleybus',
      order: 2,
      defaultEnabled: true,
    },
    { id: 'bus', label: 'Автобуси', labelEn: 'Buses', icon: 'bus', order: 3, defaultEnabled: true },
  ],
  plannerOptions: {
    modes: ['convenient', 'optimal', 'fast'],
    defaultMode: 'optimal',
    supportsAvoidChanges: true,
    supportsLowFloor: true,
    supportsPreferredLines: true,
    supportsArriveBy: true,
  },
  polling: { mapSeconds: 10, tripSeconds: 10, departuresSeconds: 15 },
}

const DEFAULT_CONFIG: ClientConfig = {
  defaultLanguage: 'UA',
  supportedLanguages: ['UA', 'EN'],
  map: {
    style: 'raster',
    tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    tileSize: 256,
    attribution: 'OpenStreetMap',
  },
}

const DEFAULT_PROFILE: UserProfile = {
  email: 'demo@onmyway.ua',
  displayName: 'Demo user',
}

const DEFAULT_PREFS: PlannerPrefs = {
  mode: 'optimal',
  types: [],
  avoidChanges: false,
  lowFloorOnly: false,
  preferredLines: [],
  avoidedLines: [],
  timeMode: 'leave',
  time: 'now',
}

const COPY = {
  UA: {
    route: 'Маршрут',
    map: 'Карта',
    departures: 'Розклад',
    tickets: 'Квитки',
    more: 'Ще',
    whereTo: 'Куди їдемо?',
    from: 'Звідки',
    to: 'Куди',
    currentLocation: 'Моє місцезнаходження',
    options: 'Опції',
    time: 'Час',
    findRoute: 'Знайти маршрут',
    finding: 'Шукаємо...',
    history: 'Історія',
    clearHistory: 'Очистити',
    noHistory: 'Історія порожня.',
    city: 'Місто',
    language: 'Мова',
    live: 'live',
    stale: 'застаріло',
  },
  EN: {
    route: 'Route',
    map: 'Map',
    departures: 'Schedules',
    tickets: 'Tickets',
    more: 'More',
    whereTo: 'Where to?',
    from: 'From',
    to: 'To',
    currentLocation: 'Current location',
    options: 'Options',
    time: 'Time',
    findRoute: 'Find route',
    finding: 'Finding...',
    history: 'History',
    clearHistory: 'Clear',
    noHistory: 'No history yet.',
    city: 'City',
    language: 'Language',
    live: 'live',
    stale: 'stale',
  },
}

const Ctx = createContext<AppState | null>(null)

function cityCenter(city: City): Place {
  const [minLng, minLat, maxLng, maxLat] = city.bbox
  return {
    name: COPY.UA.currentLocation,
    lat: (minLat + maxLat) / 2,
    lng: (minLng + maxLng) / 2,
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [cities, setCities] = useState<City[]>([FALLBACK_CITY])
  const [config, setConfig] = useState<ClientConfig>(DEFAULT_CONFIG)
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE)
  const [cityId, setCityId] = useState(FALLBACK_CITY.id)
  const [lang, setLang] = useState<Lang>('UA')
  const [recents, setRecents] = useState<Place[]>([])
  const [prefs, setPrefs] = useState<PlannerPrefs>(DEFAULT_PREFS)
  const [darkMode, setDarkModeState] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  useEffect(() => {
    getClientConfig()
      .then((cfg) => {
        setConfig(cfg)
        setLang(cfg.defaultLanguage)
      })
      .catch(() => {})
    getCities()
      .then((items) => {
        if (items.length) setCities(items)
      })
      .catch(() => {})
    getPreferences()
      .then((stored) => {
        setLang(stored.language)
        setCityId(stored.cityId)
        setRecents(stored.recentPlaces)
        setPrefs((prev) => ({ ...prev, ...stored.planner }))
        setDarkModeState(!!stored.appearance.darkMode)
      })
      .catch(() => {})
    getProfile()
      .then(setProfile)
      .catch(() => {})
  }, [])

  const city = cities.find((c) => c.id === cityId) ?? cities[0] ?? FALLBACK_CITY

  useEffect(() => {
    setRecents((prev) => (prev.length ? prev : [cityCenter(city)]))
  }, [city])

  useEffect(() => {
    const enabledModes = city.transportModes
      .filter((mode: TransportMode) => mode.defaultEnabled)
      .sort((a, b) => a.order - b.order)
      .map((mode) => mode.id)
    setPrefs((prev) => ({
      ...prev,
      mode: city.plannerOptions?.defaultMode ?? prev.mode,
      types: prev.types.length
        ? prev.types.filter((type) => enabledModes.includes(type))
        : enabledModes,
    }))
  }, [city])

  const persist = useCallback(
    (next: Partial<UserPreferences>) => {
      const body: UserPreferences = {
        language: next.language ?? lang,
        cityId: next.cityId ?? city.id,
        recentPlaces: next.recentPlaces ?? recents,
        favoriteStopIds: next.favoriteStopIds ?? [],
        favoriteRouteIds: next.favoriteRouteIds ?? [],
        planner: next.planner ?? prefs,
        appearance: next.appearance ?? { darkMode },
      }
      updatePreferences(body).catch(() => {})
    },
    [city.id, darkMode, lang, prefs, recents],
  )

  const value = useMemo<AppState>(
    () => ({
      cities,
      city,
      cityId: city.id,
      lang,
      config,
      profile,
      recents,
      prefs,
      darkMode,
      setCityId: (id) => {
        setCityId(id)
        persist({ cityId: id })
      },
      setLang: (nextLang) => {
        setLang(nextLang)
        persist({ language: nextLang })
      },
      setDarkMode: (enabled) => {
        setDarkModeState(enabled)
        persist({ appearance: { darkMode: enabled } })
      },
      addRecent: (place) =>
        setRecents((prev) => {
          const next = [place, ...prev.filter((p) => p.name !== place.name)].slice(0, 6)
          persist({ recentPlaces: next })
          return next
        }),
      clearRecents: () => {
        setRecents([])
        persist({ recentPlaces: [] })
      },
      setPrefs: (nextPrefs) => {
        setPrefs(nextPrefs)
        persist({ planner: nextPrefs })
      },
      t: (key) => COPY[lang][key],
    }),
    [cities, city, lang, config, profile, recents, prefs, darkMode, persist],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
