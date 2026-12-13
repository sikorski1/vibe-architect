import { useState } from 'react'
import { Armchair, Check, ChevronDown, Grid2X2, List, Palette, Pipette, Plus, Search, Trash2, X } from 'lucide-react'
import { roomAt, roomIds, rooms, type Scope } from '../../data/apartment.ts'
import { models, productPhoto, products, type Item, type Model } from '../../data/catalog.ts'
import { itemsIn, type Design } from '../../data/design.ts'
import { floors, paint, type Finish, type Floor } from '../../data/finishes.ts'
import { IconButton } from '../hud/IconButton.tsx'

const tabs = [
  { id: 'furniture', name: 'Furniture', icon: Armchair },
  { id: 'items', name: 'In room', icon: List },
  { id: 'floors', name: 'Flooring', icon: Grid2X2 },
  { id: 'colors', name: 'Colors', icon: Palette },
] as const

export type Tab = typeof tabs[number]['id']

interface Props {
  tab: Tab
  show: (tab: Tab | null) => void
  room: Scope
  focus: (scope: Scope) => void
  design: Design
  selected: string | null
  select: (id: string) => void
  add: (model: Model) => void
  remove: (id: string) => void
  finish: (patch: Partial<Finish>) => void
  clear: () => void
}

const categories = ['All', ...new Set(models.map(model => products[model].category))]

function simplify(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
}

function Catalog({ add }: Pick<Props, 'add'>) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const filtered = models.filter(model => {
    const p = products[model]
    return (p.category === category || category === 'All') &&
      simplify('IKEA ' + p.name + ' ' + p.type + ' ' + p.category).includes(simplify(query.trim()))
  })
  return <>
    <div className="search-field">
      <Search size={16}/>
      <input placeholder="Search IKEA furniture" type="search" aria-label="Search IKEA furniture"
        value={query} onChange={event => setQuery(event.target.value)} />
    </div>
    <div className="categories">
      {categories.map(group => <button key={group} aria-pressed={category === group}
        onClick={() => setCategory(group)}>{group}</button>)}
    </div>
    <div className="catalog">
      {filtered.map(model => {
        const product = products[model]
        return <button key={model} className="product-card" onClick={() => add(model)}
          aria-label={'Add ' + product.name + ' ' + product.type}>
          <div className="product-photo">
            <img src={productPhoto(model)} alt="" loading="lazy" draggable={false}/>
            <span className="add"><Plus size={15}/></span>
          </div>
          <strong>{product.name}</strong>
          <span>{product.type}</span>
          <small>{product.width} × {product.depth} × {product.height} cm</small>
        </button>
      })}
    </div>
    {!filtered.length && <div className="empty">
      <p>No furniture found</p>
      <button className="text-button" onClick={() => { setCategory('All'); setQuery('') }}>Clear filters</button>
    </div>}
  </>
}

function Inventory({ items, selected, select, remove, clear, show, room }: Pick<Props, 'selected' | 'select' | 'remove' | 'clear' | 'show' | 'room'> & { items: Item[] }) {
  return <>
    <div className="panel-title"><h3>Placed furniture</h3><span>{items.length}</span></div>
    {items.map(item => {
      const product = products[item.model]
      const id = roomAt(item.x, item.z)!
      return <div key={item.id} className={'item-row' + (item.id === selected ? ' current' : '')}>
        <button onClick={() => select(item.id)}>
          <img alt="" src={productPhoto(item.model)}/>
          <span><strong>{product.name}</strong><span>{product.type}</span>
            <small>{room === 'all' ? rooms[id].name : product.width + ' × ' + product.depth + ' cm'}</small>
          </span>
        </button>
        <IconButton icon={Trash2} label={'Remove ' + product.name} size={16} className="danger" onClick={() => remove(item.id)}/>
      </div>
    })}
    {items.length === 0 && <div className="empty"><p>No furniture here yet</p></div>}
    <button className="secondary" onClick={() => show('furniture')}><Plus size={16}/>Add furniture</button>
    {items.length > 0 && <button className="text-button clear" onClick={clear}>
      {room === 'all' ? 'Clear all furniture' : 'Clear room'}
    </button>}
  </>
}

function Flooring({ finishes, change }: {finishes: Finish[], change: Props['finish']}) {
  const tiles = Object.keys(floors) as Floor[]
  return <>
    {['Wood panels', 'Tiles'].map((name, i) => <section key={name}>
      <h3>{name}</h3>
      <div className="floor-grid">
        {tiles.filter(id => ['stone', 'terrazzo'].includes(floors[id].map) === Boolean(i)).map(id => {
          const selected = finishes.every(f => f.floor === id)
          const { name, map, color } = floors[id]
          return <button key={id} onClick={() => change({ floor: id })} aria-pressed={selected}>
            <span className={'floor-sample ' + map} style={{ backgroundColor: color }}>
              {selected && <span className="tick"><Check size={12}/></span>}
            </span>
            {name}
          </button>
        })}
      </div>
    </section>)}
    <h3>Panel direction</h3>
    <div className="directions">
      {[0, 90].map(angle => <button key={angle} onClick={() => change({ direction: angle })}
        aria-pressed={finishes.every(f => f.direction === angle)}>
        <span className="board-icon" style={{ transform: 'rotate(' + angle + 'deg)' }}/>
        {angle === 0 ? 'Horizontal' : 'Vertical'}
      </button>)}
    </div>
  </>
}

function Colors({ finishes, change }: {finishes: Finish[], change: Props['finish']}) {
  const targets = [
    { field: 'wall', name: 'Walls' }, { field: 'accent', name: 'Accents' },
    { field: 'fabric', name: 'Upholstery' }, { field: 'wood', name: 'Wood' },
  ] as const
  return <>
    {targets.map(({ field, name }) => {
      const current = finishes.every(f => f[field] === finishes[0][field]) ? finishes[0][field] : null
      return <section className="color-section" key={field}>
        <div className="panel-title"><h3>{name}</h3>
          <label className="hex-color" title={'Custom ' + name.toLowerCase() + ' color'}>
            <Pipette size={14}/>{current?.toUpperCase() ?? 'Mixed'}
            <input type="color" aria-label={'Custom ' + name.toLowerCase() + ' color'} value={current ?? '#ffffff'}
              onChange={event => change({ [field]: event.target.value })} />
          </label>
        </div>
        <div className="swatches">
          {paint.map(color => <button key={color} aria-label={name + ' ' + color} title={color.toUpperCase()}
            aria-pressed={current === color} style={{ backgroundColor: color }} onClick={() => change({ [field]: color })}>
            {current === color && <Check size={17}/>}
          </button>)}
        </div>
      </section>
    })}
  </>
}

export function Panel(props: Props) {
  const { design, room, tab, show, focus } = props
  const finishes = (room === 'all' ? roomIds : [room]).map(id => design.finishes[id])
  return <aside className="panel" aria-label="Redesign">
    <div className="panel-header">
      <h2>Redesign</h2>
      <IconButton icon={X} label="Close redesign" onClick={() => show(null)}/>
    </div>
    <nav className="tabs" aria-label="Design tools">
      {tabs.map(({ id, name, icon: Icon }) => <button key={id} aria-pressed={tab === id}
        onClick={() => show(id)}><Icon size={17}/>{name}</button>)}
    </nav>
    <div className="scope">
      <select aria-label="Room to redesign" value={room} onChange={event => focus(event.target.value as Scope)}>
        <option value="all">All rooms</option>
        {roomIds.map(id => <option key={id} value={id}>{rooms[id].name}</option>)}
      </select>
      <ChevronDown size={16}/>
    </div>
    <div className="panel-body" key={tab}>
      {tab === 'furniture' && <Catalog add={props.add}/>}
      {tab === 'items' && <Inventory {...props} items={itemsIn(design.items, room)}/>}
      {tab === 'floors' && <Flooring finishes={finishes} change={props.finish}/>}
      {tab === 'colors' && <Colors finishes={finishes} change={props.finish}/>}
    </div>
  </aside>
}
