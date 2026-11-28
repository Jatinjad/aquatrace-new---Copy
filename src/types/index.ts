export type Status = 'Normal' | 'Warning' | 'Critical'
export type Severity = 'High' | 'Medium' | 'Low'
export type AssetKind = 'junction' | 'valve' | 'pump' | 'reservoir' | 'sensor'
export type IncidentType = 'Pipeline' | 'Building' | 'Waterlogging' | 'Supply' | 'Sensor'
export type IncidentStatus = 'Open' | 'Assigned' | 'Inspecting' | 'Repairing' | 'Verified' | 'Closed'

export interface Zone {
  id: string
  name: string
}

export interface Asset {
  id: string
  kind: AssetKind
  name: string
  zoneId: string
  lat: number
  lng: number
  status: Status
  flow?: number
  pressure?: number
}

export interface Pipe {
  id: string
  name: string
  from: string
  to: string
  zoneId: string
  diameterMm: number
  flow: number
  pressureDropBar: number
  anomaly: string | null
}

export interface Building {
  id: string
  name: string
  zoneId: string
  dailyLitres: number
  baselineLitres: number
}

export interface Hotspot {
  id: string
  name: string
  zoneId: string
  lat: number
  lng: number
  drainageCapacity: number
}

export interface SupplyZone {
  zoneId: string
  supplyMld: number
  demandMld: number
}

export interface Incident {
  id: string
  title: string
  type: IncidentType
  zoneId: string
  severity: Severity
  status: IncidentStatus
  assignee: string | null
  inspectionNote: string
  verified: boolean
  reportedAt: string
}

export type NewIncidentInput = Pick<Incident, 'title' | 'type' | 'zoneId' | 'severity'>

export interface AppData {
  zones: Zone[]
  assets: Asset[]
  pipes: Pipe[]
  buildings: Building[]
  hotspots: Hotspot[]
  supply: SupplyZone[]
  incidents: Incident[]
}