import type { Asset, Building, Hotspot, Incident, Pipe, SupplyZone, Zone } from '../types'

// MOCK DATA: illustrative prototype network, not real municipal data.

export const NETWORK_CENTER: [number, number] = [23.2599, 77.4126]

export const staff = ['Field Team A', 'Field Team B', 'Inspection Unit C']

export const zones: Zone[] = [
  { id: 'Z1', name: 'North' },
  { id: 'Z2', name: 'East' },
  { id: 'Z3', name: 'South' },
  { id: 'Z4', name: 'West' },
  { id: 'Z5', name: 'Central' },
]

export const assets: Asset[] = [
  { id: 'A1', kind: 'reservoir', name: 'Central Reservoir', zoneId: 'Z5', lat: 23.26, lng: 77.415, status: 'Normal' },
  { id: 'A2', kind: 'pump', name: 'Main Pump Station', zoneId: 'Z5', lat: 23.259, lng: 77.4135, status: 'Normal', flow: 1200, pressure: 5.2 },
  { id: 'A5', kind: 'valve', name: 'East Isolation Valve', zoneId: 'Z2', lat: 23.263, lng: 77.4215, status: 'Normal' },
  { id: 'A6', kind: 'junction', name: 'South Junction', zoneId: 'Z3', lat: 23.252, lng: 77.419, status: 'Normal' },
  { id: 'A8', kind: 'junction', name: 'Ridge Junction', zoneId: 'Z1', lat: 23.2665, lng: 77.413, status: 'Normal' },
  { id: 'A9', kind: 'valve', name: 'West Valve', zoneId: 'Z4', lat: 23.256, lng: 77.4065, status: 'Normal' },
  { id: 'S-101', kind: 'sensor', name: 'North Zone Sensor', zoneId: 'Z1', lat: 23.2599, lng: 77.4126, status: 'Normal', flow: 420, pressure: 4.8 },
  { id: 'S-102', kind: 'sensor', name: 'East Zone Sensor', zoneId: 'Z2', lat: 23.265, lng: 77.425, status: 'Warning', flow: 580, pressure: 3.1 },
  { id: 'S-103', kind: 'sensor', name: 'South Zone Sensor', zoneId: 'Z3', lat: 23.25, lng: 77.42, status: 'Normal', flow: 390, pressure: 4.5 },
  { id: 'S-104', kind: 'sensor', name: 'West Zone Sensor', zoneId: 'Z4', lat: 23.255, lng: 77.4, status: 'Critical', flow: 610, pressure: 2.2 },
  { id: 'S-105', kind: 'sensor', name: 'Central Zone Sensor', zoneId: 'Z5', lat: 23.2606, lng: 77.4138, status: 'Normal', flow: 450, pressure: 4.6 },
]

export const pipes: Pipe[] = [
  { id: 'PL-01', name: 'Central Trunk Main', from: 'A1', to: 'A2', zoneId: 'Z5', diameterMm: 300, flow: 980, pressureDropBar: 0.4, anomaly: null },
  { id: 'PL-02', name: 'North Feeder', from: 'A2', to: 'S-101', zoneId: 'Z1', diameterMm: 250, flow: 420, pressureDropBar: 0.3, anomaly: null },
  { id: 'PL-03', name: 'North-East Link', from: 'S-101', to: 'S-102', zoneId: 'Z1', diameterMm: 200, flow: 580, pressureDropBar: 1.6, anomaly: 'Flow variation' },
  { id: 'PL-04', name: 'East Distribution', from: 'S-102', to: 'A5', zoneId: 'Z2', diameterMm: 200, flow: 540, pressureDropBar: 0.5, anomaly: null },
  { id: 'PL-05', name: 'Central Connector', from: 'A1', to: 'S-105', zoneId: 'Z5', diameterMm: 150, flow: 450, pressureDropBar: 0.2, anomaly: null },
  { id: 'PL-06', name: 'West Feeder', from: 'S-105', to: 'S-104', zoneId: 'Z4', diameterMm: 250, flow: 610, pressureDropBar: 2.1, anomaly: 'Possible leak' },
  { id: 'PL-07', name: 'West Distribution', from: 'S-104', to: 'A9', zoneId: 'Z4', diameterMm: 200, flow: 600, pressureDropBar: 0.6, anomaly: null },
  { id: 'PL-08', name: 'South Main', from: 'A1', to: 'A6', zoneId: 'Z3', diameterMm: 300, flow: 390, pressureDropBar: 0.3, anomaly: null },
  { id: 'PL-09', name: 'South Feeder', from: 'A6', to: 'S-103', zoneId: 'Z3', diameterMm: 200, flow: 390, pressureDropBar: 0.2, anomaly: null },
  { id: 'PL-10', name: 'Ridge Link', from: 'S-101', to: 'A8', zoneId: 'Z1', diameterMm: 150, flow: 210, pressureDropBar: 0.1, anomaly: null },
]

export const buildings: Building[] = [
  { id: 'B-01', name: 'Residential Block A', zoneId: 'Z1', dailyLitres: 9200, baselineLitres: 8000 },
  { id: 'B-02', name: 'Commercial Complex B', zoneId: 'Z2', dailyLitres: 21500, baselineLitres: 15000 },
  { id: 'B-03', name: 'School Campus C', zoneId: 'Z3', dailyLitres: 6100, baselineLitres: 6000 },
  { id: 'B-04', name: 'Hospital Wing D', zoneId: 'Z5', dailyLitres: 18400, baselineLitres: 17000 },
  { id: 'B-05', name: 'Apartment Tower E', zoneId: 'Z4', dailyLitres: 14800, baselineLitres: 9000 },
  { id: 'B-06', name: 'Market Hall F', zoneId: 'Z3', dailyLitres: 4200, baselineLitres: 4000 },
]

export const hotspots: Hotspot[] = [
  { id: 'H-01', name: 'Low-lying Underpass', zoneId: 'Z4', lat: 23.2555, lng: 77.4045, drainageCapacity: 40 },
  { id: 'H-02', name: 'Market Road Drain', zoneId: 'Z3', lat: 23.2525, lng: 77.4205, drainageCapacity: 30 },
  { id: 'H-03', name: 'Riverside Outfall', zoneId: 'Z2', lat: 23.2625, lng: 77.427, drainageCapacity: 55 },
  { id: 'H-04', name: 'Stadium Junction', zoneId: 'Z1', lat: 23.266, lng: 77.411, drainageCapacity: 35 },
]

export const supplyZones: SupplyZone[] = [
  { zoneId: 'Z1', supplyMld: 12, demandMld: 10 },
  { zoneId: 'Z2', supplyMld: 9, demandMld: 10 },
  { zoneId: 'Z3', supplyMld: 6, demandMld: 8 },
  { zoneId: 'Z4', supplyMld: 5, demandMld: 7 },
  { zoneId: 'Z5', supplyMld: 14, demandMld: 12 },
]

export const incidents: Incident[] = [
  { id: 'I-101', title: 'Flow variation on North-East link', type: 'Pipeline', zoneId: 'Z1', severity: 'Medium', status: 'Inspecting', assignee: 'Field Team A', inspectionNote: 'Crew scheduled to check valve seals.', verified: false, reportedAt: '2026-11-29 08:35' },
  { id: 'I-102', title: 'Possible leak on West feeder', type: 'Pipeline', zoneId: 'Z4', severity: 'High', status: 'Open', assignee: null, inspectionNote: '', verified: false, reportedAt: '2026-11-29 10:42' },
  { id: 'I-103', title: 'Sensor S-102 communication lost', type: 'Sensor', zoneId: 'Z2', severity: 'Medium', status: 'Assigned', assignee: 'Inspection Unit C', inspectionNote: '', verified: false, reportedAt: '2026-11-29 09:18' },
  { id: 'I-104', title: 'Continuous flow at Apartment Tower E', type: 'Building', zoneId: 'Z4', severity: 'High', status: 'Repairing', assignee: 'Field Team B', inspectionNote: 'Faulty flush valve identified.', verified: false, reportedAt: '2026-11-28 16:05' },
  { id: 'I-105', title: 'Underpass waterlogging during rain', type: 'Waterlogging', zoneId: 'Z4', severity: 'High', status: 'Open', assignee: null, inspectionNote: '', verified: false, reportedAt: '2026-11-29 07:50' },
  { id: 'I-106', title: 'Low supply pressure in South zone', type: 'Supply', zoneId: 'Z3', severity: 'Medium', status: 'Verified', assignee: 'Field Team A', inspectionNote: 'Valve reopened, pressure restored.', verified: true, reportedAt: '2026-11-27 13:20' },
  { id: 'I-107', title: 'Drain blockage at Market Road', type: 'Waterlogging', zoneId: 'Z3', severity: 'Low', status: 'Closed', assignee: 'Field Team C', inspectionNote: 'Debris cleared.', verified: true, reportedAt: '2026-11-26 11:00' },
  { id: 'I-108', title: 'Pump pressure dip at main station', type: 'Pipeline', zoneId: 'Z5', severity: 'Low', status: 'Closed', assignee: 'Inspection Unit C', inspectionNote: 'Normal after recalibration.', verified: true, reportedAt: '2026-11-25 15:40' },
]