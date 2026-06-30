import { api } from '@/api/client'

export interface City {
  id: string
  name: string
  bbox: number[]
  hasLive: boolean
  hasRouting: boolean
  adapter: string
}

export interface Route {
  id: string
  shortName: string
  longName: string
  type: string
  color: string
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
}

export interface Itinerary {
  durationSeconds: number
  transfers: number
  departAt: string
  arriveAt: string
  legs: Leg[]
}

export type RouteMode = 'fast' | 'optimal' | 'convenient'
export type TransportType = 'tram' | 'trolleybus' | 'bus' | 'train'

export interface JourneyOptions {
  mode: RouteMode
  modes: TransportType[]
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
  priceUah: number
  status: string
  purchasedAt: string
  pass: Pass | null
}

export interface TicketWithPayment extends Ticket {
  paymentUrl: string
}

export interface ValidationResult {
  valid: boolean
  reason: string
  ticketId: string | null
}

export interface UzTrain {
  trainNumber: string
  from: string
  to: string
  departAt: string
  arriveAt: string
  deeplink: string
}

export const getCities = () => api<City[]>('/cities')

export const getRoutes = (cityId: string) => api<Route[]>(`/cities/${cityId}/routes`)

export const getStops = (cityId: string) => api<Stop[]>(`/cities/${cityId}/stops`)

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

export const getUz = (from: string, to: string, date: string) =>
  api<UzTrain[]>(
    `/uz/schedule?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}`,
  )
