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

export const getCities = () => api<City[]>('/cities')

export const getRoutes = (cityId: string) => api<Route[]>(`/cities/${cityId}/routes`)

export const getVehicles = (cityId: string, routes: string[] = []) => {
  const q = routes.length ? `?routes=${routes.join(',')}` : ''
  return api<VehicleFeed>(`/cities/${cityId}/vehicles${q}`)
}
