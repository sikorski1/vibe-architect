import { useId } from 'react'
import { Expand } from 'lucide-react'
import { fixtureRect, radiators, partitions, roomAt, roomIds, rooms, type Rect, type Scope } from '../../data/apartment.ts'
import { isRug, itemProduct, type Item } from '../../data/catalog.ts'
import type { Design } from '../../data/design.ts'
import { floorPreview, floors, paintSurfaces, wallColor, type Finish } from '../../data/finishes.ts'
import { t } from '../../i18n.ts'
import { doorSwings } from '../../scene/rooms/measurements.ts'

function Block({ rect: [left, top, right, bottom] }: { rect: Rect }) {
  return <rect x={left} y={top} width={right - left} height={bottom - top} />
}

function PlanItem({ item, finish, selected }: {item: Item, finish?: Finish, selected: boolean}) {
  const { width, depth, type } = itemProduct(item)
  const { model } = item
  const w = width / 100, d = depth / 100
  const sofa = /sofa/i.test(type)
  const bed = /bed$/i.test(type) && !sofa
  const plant = model === 'fejka' || model === 'monstera'
  const round = plant || ['docksta', 'arstid', 'gladom', 'stockholm'].includes(model)
  const color = isRug(item) || plant ? finish?.accent :
    sofa || bed || /chair/i.test(type) ? finish?.fabric : finish?.wood
  const fill = selected ? '#087550' : finish ? item.color ?? color : undefined
  return <g transform={`translate(${item.x} ${item.z}) rotate(${-item.angle})`}
    stroke={selected ? '#003122' : undefined} strokeWidth={selected ? '.065' : undefined}>
    <rect width={w} height={d} x={-w / 2} y={-d / 2} fill={fill} rx={round ? 1 : .045}/>
    {finish && !selected && <>
      {bed && <>
        <rect x={-.46 * w} y={-.42 * d} width={w * .92} height={d * .83} rx=".05" fill="#fffbf2"/>
        <rect x={-.48 * w} y={-.17 * d} width={w * .96} height={d * .63} rx=".05" fill={fill}/>
        {[-.225, .225].map(x => <rect key={x} x={(x - .2) * w} y={-.385 * d} width={w * .4}
          height={d * .17} rx=".05" fill="#fcf6ec"/>)}
      </>}
      {sofa && <>
        <path d={`M${-w * .46} ${-d * .2}h${w * .92}M0 ${-d * .5}v${d}`} fill="none"/>
        {[-1, 1].map(s => <rect key={s} x={(s * .25 - .15) * w} y={-.32 * d} width={w * .3}
          height={d * .23} rx=".05" fill={model === 'komma' ? '#fff8ee' : finish.accent}/>)}
      </>}
      {plant && <circle r=".21" fill="#61805c" fillOpacity=".87"/>}
      {isRug(item) && <rect x={-w * .46} y={-d * .45} width={.92 * w} height={.9 * d} rx=".03" fill="none" stroke="#fff9"/>}
      {/chair/i.test(type) && <path d={`M${-w * .46} ${-d * .36}h${w * .92}`} fill="none"/>}
    </>}
  </g>
}

export function PlanDrawing({ design, room, selected }: { design: Design, room?: Scope, selected?: string }) {
  const patternId = useId()
  const fittings = [...radiators]
  for (const id of design.fixtures) {
    const rect = fixtureRect(id)
    if (rect) fittings.push(rect)
  }
  const items = room ? design.items.filter(item => !isRug(item)) :
    [...design.items].sort((a, b) => +isRug(b) - +isRug(a))
  return <svg viewBox="-1.99 -.49 14.37 6.72" aria-hidden>
    {roomIds.map(id => {
      const { floor, direction } = design.finishes[id]
      const { map, color } = floors[floor]
      const pattern = patternId + id
      return <g key={id} fill={!room ? `url(#${pattern})` : room === id ? '#bad3c5' : '#f1ede4'}>
        {!room && <defs>
          <pattern id={pattern} width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform={`rotate(${direction})`}>
            <rect width="2.4" height="2.4" fill={color}/>
            <image width="2.4" height="2.4" href={floorPreview(map)} opacity=".42"/>
          </pattern>
        </defs>}
        {rooms[id].sections.map((rect, i) => <Block key={i} rect={rect} />)}
      </g>
    })}
    {!room && <path transform="scale(.01)" d={doorSwings} stroke="#5d655b" strokeWidth="2" fill="none"/>}
    <g fill={room ? '#c6bdab' : '#ede8dd'} stroke={room ? undefined : '#635c51'} strokeWidth=".023">
      {fittings.map((rect, i) => <Block key={i} rect={rect} />)}
      {items.map(item => <PlanItem key={item.id} item={item} selected={item.id === selected}
        finish={room ? undefined : design.finishes[roomAt(item.x, item.z) ?? 'living']}/>)}
    </g>
    <g fill="#627064" stroke="#627064" strokeWidth=".085">
      <path d="M0 0H3.6V-.24H-.38V.66H0ZM0 2.64H-.38V3.78H0ZM0 4.74H-.38V5.94H12.06V3.99H11.7V5.65H0ZM4.65 0V-.24H5.6V1.09H12.06V2.01H11.7V1.35H5.34V0Z"/>
      {partitions.slice(2, 3).concat(partitions.slice(4)).map((r, i) => <Block rect={r} key={i}/>)}
      <path d="M5.99 2.61H6.83M7.75 2.61H8.55M8.55 5.65V2.41M8.55 1.49V1.35" fill="none" strokeWidth=".18"/>
    </g>
    <path d="M-.37 .18H-1.78V5.76H-.37M-.19 .66V4.74M11.88 2.01V3.99" fill="none" stroke="#87a6a4" strokeWidth=".115"/>
    {!room && roomIds.map(id => paintSurfaces[id].map(({ side, path }) =>
      <path key={id + side} d={path} fill="none" stroke={wallColor(design.finishes[id], side)} strokeWidth=".068"/>
    ))}
  </svg>
}

export function MiniMap({ design, room, onClick }: { design: Design, room: Scope, onClick: () => void }) {
  return <button type="button" className="minimap surface" title={t('Open floor plan')} aria-label={t('Open floor plan')} onClick={onClick}>
    <PlanDrawing design={design} room={room}/>
    <Expand size={14} className="expand-map" />
  </button>
}
