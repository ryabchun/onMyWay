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

export const getCities = () => api<City[]>('/cities')

export const getRoutes = (cityId: string) => api<Route[]>(`/cities/${cityId}/routes`)

export const getStops = (cityId: string) => api<Stop[]>(`/cities/${cityId}/stops`)

export const getVehicles = (cityId: string, routes: string[] = []) => {
  const q = routes.length ? `?routes=${routes.join(',')}` : ''
  return api<VehicleFeed>(`/cities/${cityId}/vehicles${q}`)
}

export const planJourney = (cityId: string, from: LatLng, to: LatLng) =>
  api<Itinerary[]>('/journeys', {
    method: 'POST',
    body: JSON.stringify({ cityId, from, to }),
  })
