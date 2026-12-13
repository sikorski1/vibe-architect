import { Expand } from 'lucide-react'
import { fittings, partitions, roomIds, rooms, type Rect, type Scope } from '../../data/apartment.ts'
import { products, type Item } from '../../data/catalog.ts'

function Block({ rect: [left, top, right, bottom] }: { rect: Rect }) {
  return <rect x={left} y={top} width={right - left} height={bottom - top} />
}

export function MiniMap({ items, room, onClick }: { items: Item[], room: Scope, onClick: () => void }) {
  return <button type="button" className="minimap surface" title="Open floor plan" aria-label="Open floor plan" onClick={onClick}>
    <svg viewBox="-1.99 -.49 14.37 6.72" aria-hidden>
      {roomIds.map(id => <g key={id} fill={room === id ? '#bad3c5' : '#f1ede4'}>
        {rooms[id].sections.map((rect, i) => <Block key={i} rect={rect} />)}
      </g>)}
      <g fill="#c6bdab">
        {fittings.map((rect, i) => <Block key={i} rect={rect} />)}
        {items.filter(item => item.model !== 'lohals').map(item => {
          const { width, depth } = products[item.model]
          const w = Math.max(.31, width / 100), d = Math.max(.31, depth / 100)
          return <rect key={item.id} width={w} height={d} x={-w / 2} y={-d / 2}
            rx={['fejka','monstera','docksta','arstid','gladom','stockholm'].includes(item.model) ? 1 : .065}
            transform={`translate(${item.x} ${item.z}) rotate(${-item.angle})`}/>
        })}
      </g>
      <g fill="#627064" stroke="#627064" strokeWidth=".085">
        <path d="M0 0H3.6V-.24H-.38V.66H0ZM0 2.64H-.38V3.78H0ZM0 4.74H-.38V5.94H12.06V3.99H11.7V5.65H0ZM4.65 0V-.24H5.6V1.09H12.06V2.01H11.7V1.35H5.34V0Z"/>
        {partitions.slice(2, 3).concat(partitions.slice(4)).map((r, i) => <Block rect={r} key={i}/>)}
        <path d="M5.99 2.61H6.83M7.75 2.61H8.55M8.55 5.65V2.41M8.55 1.49V1.35" fill="none" strokeWidth=".18"/>
      </g>
      <path d="M-.37 .18H-1.78V5.76H-.37M-.19 .66V4.74M11.88 2.01V3.99" fill="none" stroke="#87a6a4" strokeWidth=".115"/>
    </svg>
    <Expand size={14} className="expand-map" />
  </button>
}
