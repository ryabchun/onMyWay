import { api } from '@/api/client'

export interface City {
  id: string
  name: string
  bbox: number[]
  hasLive: boolean
  hasRouting: boolean
  adapter: string
  currency: string
  transportModes: TransportMode[]
  plannerOptions: PlannerOptions | null
  polling: PollingConfig | null
}

export interface TransportMode {
  id: string
  label: string
  labelEn: string
  icon: string
  order: number
  defaultEnabled: boolean
}

export interface PlannerOptions {
  modes: RouteMode[]
  defaultMode: RouteMode
  supportsAvoidChanges: boolean
  supportsLowFloor: boolean
  supportsPreferredLines: boolean
  supportsArriveBy: boolean
}

export interface PollingConfig {
  mapSeconds: number
  tripSeconds: number
  departuresSeconds: number
}

export interface MapConfig {
  style: string
  tileUrl: string
  tileSize: number
  attribution: string
}

export interface ClientConfig {
  defaultLanguage: 'UA' | 'EN'
  supportedLanguages: Array<'UA' | 'EN'>
  map: MapConfig
}

export interface Route {
  id: string
  shortName: string
  longName: string
  type: string
  color: string
}

export interface RouteDetail extends Route {
  stops: Stop[]
  shape: LatLng[]
}

export interface Stop {
  id: string
  name: string
  lat: number
  lng: number
}

export interface LatLng {
  lat: number
  lng: number
}

export interface Place {
  name: string
  lat: number
  lng: number
  kind?: string
}

export interface VehiclePosition {
  vehicleId: string
  routeShortName: string
  lat: number
  lng: number
  speed: number
  bearing: number
  govNumber: string
  timestamp: string
}

export interface VehicleFeed {
  freshness: { stale: boolean; ageSeconds: number; source: string }
  vehicles: VehiclePosition[]
}

export interface Leg {
  mode: string
  routeShortName: string | null
  from: Stop
  to: Stop
  polyline: LatLng[]
  durationSeconds: number
  etaSeconds: number | null
  trainNumber?: string | null
  deeplink?: string | null
}

export interface Itinerary {
  durationSeconds: number
  transfers: number
  departAt: string
  arriveAt: string
  legs: Leg[]
}

export type RouteMode = 'fast' | 'optimal' | 'convenient'
export type TransportType = string

export interface JourneyOptions {
  mode: RouteMode
  modes: TransportType[]
  avoidChanges?: boolean
  lowFloorOnly?: boolean
  preferredLines?: string[]
  avoidedLines?: string[]
  timeMode?: 'leave' | 'arrive'
  time?: string
}

export interface Departure {
  routeShortName: string
  headsign: string
  etaSeconds: number
  realtime: boolean
}

export interface Pass {
  qrPayload: string
  validFrom: string
  validTo: string
}

export interface Ticket {
  id: string
  cityId: string
  tariff: string
  price: number
  currency?: string
  status: string
  purchasedAt: string
  pass: Pass | null
}

export interface TicketWithPayment extends Ticket {
  paymentUrl: string
}

export interface TicketProduct {
  id: string
  cityId: string
  name: string
  nameEn: string
  description: string
  descriptionEn: string
  price: number
  currency: string
  kind: string
  quantity: number
  validityMinutes: number | null
  activationMode: string
  concession: boolean
}

export interface UserPreferences {
  language: 'UA' | 'EN'
  cityId: string
  recentPlaces: Place[]
  favoriteStopIds: string[]
  favoriteRouteIds: string[]
  planner: Partial<JourneyOptions>
  appearance: { darkMode?: boolean }
}

export interface UserProfile {
  email: string
  displayName: string
}

export interface ValidationResult {
  valid: boolean
  reason: string
  ticketId: string | null
}

// price comes from the API in minor units (kopiykas/cents); 1400 -> "14.00"
export const formatPrice = (price: number, currency = 'UAH') =>
  `${(price / 100).toFixed(2)} ${currency}`

export const getCities = () => api<City[]>('/cities')

export const getClientConfig = () => api<ClientConfig>('/config/client')

export const getPreferences = () => api<UserPreferences>('/me/preferences')

export const updatePreferences = (prefs: UserPreferences) =>
  api<UserPreferences>('/me/preferences', { method: 'PUT', body: JSON.stringify(prefs) })

export const getProfile = () => api<UserProfile>('/me/profile')

export const getRoutes = (cityId: string) => api<Route[]>(`/cities/${cityId}/routes`)

export const getRouteDetail = (cityId: string, routeId: string) =>
  api<RouteDetail>(`/cities/${cityId}/routes/${routeId}`)

export const getStops = (cityId: string) => api<Stop[]>(`/cities/${cityId}/stops`)

export const searchPlaces = (cityId: string, q: string) =>
  api<Place[]>(`/cities/${cityId}/places/search?q=${encodeURIComponent(q)}`)

export const getVehicles = (cityId: string, routes: string[] = []) => {
  const q = routes.length ? `?routes=${routes.join(',')}` : ''
  return api<VehicleFeed>(`/cities/${cityId}/vehicles${q}`)
}

export const planJourney = (cityId: string, from: LatLng, to: LatLng, options: JourneyOptions) =>
  api<Itinerary[]>('/journeys', {
    method: 'POST',
    body: JSON.stringify({ cityId, from, to, options }),
  })

export const getDepartures = (stopId: string) => api<Departure[]>(`/stops/${stopId}/departures`)

export const getTickets = () => api<Ticket[]>('/tickets')

export const getTicketProducts = (cityId: string) =>
  api<TicketProduct[]>(`/cities/${cityId}/ticket-products`)

export const buyTicket = (cityId: string, tariff: string) =>
  api<TicketWithPayment>('/tickets', {
    method: 'POST',
    body: JSON.stringify({ cityId, tariff }),
  })

export const payTicket = (invoiceId: string) =>
  api<{ ok: boolean }>('/payments/monobank/webhook', {
    method: 'POST',
    body: JSON.stringify({ invoiceId, status: 'success' }),
  })

export const validateTicket = (qr: string) =>
  api<ValidationResult>('/validate', { method: 'POST', body: JSON.stringify({ qr }) })
