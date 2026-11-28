import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip } from 'react-leaflet'
import { NETWORK_CENTER } from '../data/mock'
import type { AppData, Asset, Pipe, Status } from '../types'

// OpenStreetMap tiles include street and place names. A CSS filter darkens them.
const TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; OpenStreetMap contributors'

const statusHex: Record<Status, string> = {
  Normal: '#10b981',
  Warning: '#f59e0b',
  Critical: '#ef4444',
}

const LABELLED_KINDS: Asset['kind'][] = ['reservoir', 'pump', 'sensor']

function pipePath(p: Pipe, assets: Asset[]): [number, number][] {
  const a = assets.find((x) => x.id === p.from)
  const b = assets.find((x) => x.id === p.to)
  return a && b ? [[a.lat, a.lng], [b.lat, b.lng]] : []
}

export function LiveMap({ data, height = 300 }: { data: AppData; height?: number }) {
  return (
    <div className="w-full rounded-md overflow-hidden border border-slate-800" style={{ height }}>
      <MapContainer
        center={NETWORK_CENTER}
        zoom={14}
        scrollWheelZoom={false}
        className="dark-map h-full w-full"
      >
        <TileLayer attribution={ATTRIBUTION} url={TILES} />

        {data.pipes.map((p) => (
          <Polyline
            key={p.id}
            positions={pipePath(p, data.assets)}
            pathOptions={{
              color: p.anomaly ? '#f59e0b' : '#22d3ee',
              weight: p.anomaly ? 4 : 3,
              opacity: 0.9,
              className: p.anomaly ? 'flow-pipe-alert' : 'flow-pipe',
            }}
          />
        ))}

        {data.assets
          .filter((a) => LABELLED_KINDS.includes(a.kind))
          .map((a) => (
            <CircleMarker
              key={a.id}
              center={[a.lat, a.lng]}
              radius={a.kind === 'sensor' ? (a.status === 'Critical' ? 9 : 7) : 10}
              pathOptions={{
                color: '#ffffff',
                weight: 2,
                fillColor: a.kind === 'sensor' ? statusHex[a.status] : '#38bdf8',
                fillOpacity: 1,
                className:
                  a.status === 'Critical' ? 'pulse-critical' : a.status === 'Warning' ? 'pulse-warn' : '',
              }}
            >
              <Tooltip permanent direction="top" offset={[0, -10]} className="asset-label">
                {a.name}
              </Tooltip>
            </CircleMarker>
          ))}
      </MapContainer>
    </div>
  )
}