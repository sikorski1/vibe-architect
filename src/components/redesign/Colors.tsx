import { useState } from 'react'
import { Check, Pipette } from 'lucide-react'
import { roomBounds, rooms, type Scope } from '../../data/apartment.ts'
import { paint, paintSurfaces, wallColor, type Face, type Finish } from '../../data/finishes.ts'
import { getLang, t } from '../../i18n.ts'

const targets = [
  { field: 'wall', name: 'Walls' }, { field: 'accent', name: 'Accents' },
  { field: 'fabric', name: 'Upholstery' }, { field: 'wood', name: 'Wood' },
] as const

interface Props {
  finishes: Finish[]
  room: Scope
  change: (patch: Partial<Finish>) => void
  faceWall: (yaw: number) => void
}

export function Colors({ finishes, room, change, faceWall }: Props) {
  const [side, setSide] = useState<Face | 'all'>('all')
  const finish = finishes[0]
  const surfaces = room === 'all' ? [] : paintSurfaces[room]
  const [l, top, r, b] = roomBounds(room)
  const mixed = finishes.some(f => Object.keys(f.walls ?? {}).length)
  function choose(id: Face | 'all') {
    setSide(id)
    const surface = surfaces.find(s => s.side === id)
    if (surface) faceWall(surface.yaw)
  }
  function paintWall(color: string) {
    if (side === 'all') return change({ wall: color })
    const walls = { ...finish.walls, [side]: color }
    if (color === finish.wall) delete walls[side]
    change({ walls: Object.keys(walls).length ? walls : undefined })
  }
  return <>
    {room === 'all' ? <p className="panel-note">{t('Choose a room above to paint individual walls. Painting all walls clears individual wall colors.')}</p> :
      <div className="wall-picker">
        <svg viewBox={[l - .54, top - .54, r - l + 1.08, b - top + 1.08].join(' ')} aria-hidden>
          {rooms[room].sections.map(([x, y, right, bottom], i) =>
            <rect key={i} x={x} y={y} width={right - x} height={bottom - y} fill="#ebe9e0"/>)}
          {surfaces.map(s => <g key={s.side} onClick={() => choose(s.side)}>
            <path d={s.path} stroke={s.side === side ? '#0f7253' : '#9a9d8f'} strokeWidth={s.side === side ? .38 : .25}/>
            <path d={s.path} stroke={wallColor(finish, s.side)} strokeWidth=".16"/>
            <path d={s.path} stroke="transparent" strokeWidth=".82"/>
          </g>)}
        </svg>
        <div>
          <label>{t('Paint surface')}
            <select aria-label={t('Paint surface')} value={side} onChange={event => choose(event.target.value as Face | 'all')}>
              <option value="all">{t('All walls')}</option>
              {surfaces.map(s => <option key={s.side} value={s.side}>{t(s.name)}{finish.walls?.[s.side] ? ' •' : ''}</option>)}
            </select>
          </label>
          {side !== 'all' && finish.walls?.[side] ? <button className="text-button" onClick={() => paintWall(finish.wall)}>
            {t('Use room color')}
          </button> : <p>{side === 'all' && mixed ? t('Painting all walls replaces individual colors.') : t('Pick a wall on the plan or in the list.')}</p>}
        </div>
      </div>}
    {targets.map(({ field, name }) => {
      const current = field === 'wall' && side !== 'all' ? wallColor(finish, side) :
        (field !== 'wall' || !mixed) && finishes.every(f => f[field] === finish[field]) ? finish[field] : null
      const apply = (color: string) => field === 'wall' ? paintWall(color) : change({ [field]: color })
      const label = t(name).toLocaleLowerCase(getLang() === 'pl' ? 'pl' : 'en')
      const custom = t('Custom {name} color', { name: label })
      return <section className="color-section" key={field}>
        <div className="panel-title"><h3>{field === 'wall' && side !== 'all' ? t('Wall paint') : t(name)}</h3>
          <label className="hex-color" title={custom}>
            <Pipette size={14}/>{current?.toUpperCase() ?? t('Mixed')}
            <input type="color" aria-label={custom} value={current ?? '#ffffff'}
              onChange={event => apply(event.target.value)} />
          </label>
        </div>
        <div className="swatches">
          {paint.map(color => <button key={color} aria-label={t(name) + ' ' + color} title={color.toUpperCase()}
            aria-pressed={current === color} style={{ backgroundColor: color }} onClick={() => apply(color)}>
            {current === color && <Check size={17}/>}
          </button>)}
        </div>
      </section>
    })}
  </>
}
