import * as mock from '../data/mock'
import type { AppData } from '../types'

// Set VITE_API_URL in a .env.local file (e.g. VITE_API_URL=http://localhost:8000) to use the real backend.
// If it is not set, the app uses the mock data in src/data/mock.ts.
const API_URL = import.meta.env.VITE_API_URL as string | undefined

export const usingMockData = !API_URL

async function request<T>(path: string, fallback: T): Promise<T> {
  if (!API_URL) return fallback
  const response = await fetch(`${API_URL}${path}`)
  if (!response.ok) throw new Error(`Request to ${path} failed with status ${response.status}`)
  return (await response.json()) as T
}

export const api = {
  network: () =>
    request<Pick<AppData, 'zones' | 'assets' | 'pipes'>>('/network', {
      zones: mock.zones,
      assets: mock.assets,
      pipes: mock.pipes,
    }),
  buildings: () => request<AppData['buildings']>('/buildings', mock.buildings),
  hotspots: () => request<AppData['hotspots']>('/waterlogging/hotspots', mock.hotspots),
  supply: () => request<AppData['supply']>('/supply/zones', mock.supplyZones),
  incidents: () => request<AppData['incidents']>('/incidents', mock.incidents),
}