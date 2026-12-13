import { useRef, useState } from 'react'
import { Armchair, ArrowLeftRight, Box, Calculator as CalculatorIcon, Check, ChevronDown, Grid2X2, List, Palette, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react'
import { fixtureIds, fixtures, roomAt, roomIds, rooms, type FixtureId, type Scope } from '../../data/apartment.ts'
import { pln } from '../../data/budget.ts'
import { itemPrice, itemProduct, models, productPhoto, products, type Item, type Model } from '../../data/catalog.ts'
import { itemsIn, type Design } from '../../data/design.ts'
import { floorPreview, floors, type Finish, type Floor } from '../../data/finishes.ts'
import { Colors } from './Colors.tsx'
import { Calculator } from './Calculator.tsx'
import { Thumbnail } from '../hud/Inspector.tsx'
import { IconButton } from '../hud/IconButton.tsx'

const tabs = [
  { id: 'furniture', name: 'Furniture', icon: Armchair },
  { id: 'items', name: 'In room', icon: List },
  { id: 'floors', name: 'Flooring', icon: Grid2X2 },
  { id: 'colors', name: 'Colors', icon: Palette },
] as const

export type Tab = typeof tabs[number]['id'] | 'replace'

interface Props {
  tab: Tab
  show: (tab: Tab | null) => void
  room: Scope
  focus: (scope: Scope) => void
  design: Design
  selected?: Item
  custom: () => void
  shopping: () => void
  toggleFixture: (id: FixtureId) => void
  faceWall: (yaw: number) => void
  commit: (design: Design) => void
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

function Catalog({ add, custom, replacing }: Pick<Props, 'add' | 'custom'> & {replacing?: Item}) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const filtered = models.filter(model => {
    const p = products[model]
    return (p.category === category || category === 'All') &&
      simplify(p.brand + ' ' + p.name + ' ' + p.type + ' ' + p.category).includes(simplify(query.trim()))
  })
  return <>
    {replacing && <p className="swap-hint">Choose a replacement for <strong>{itemProduct(replacing).name}</strong>. Position and angle stay the same.</p>}
    <div className="catalog-tools">
      <div className="search-field">
        <Search size={16}/>
        <input placeholder="Search furniture" type="search" aria-label="Search furniture"
          value={query} onChange={event => setQuery(event.target.value)} />
      </div>
      <button className="custom-btn" onClick={custom} aria-label="Custom furniture"><Box size={16}/>Custom</button>
    </div>
    <div className="categories">
      {categories.map(group => <button key={group} aria-pressed={category === group}
        onClick={() => setCategory(group)}>{group}</button>)}
    </div>
    <div className="catalog">
      {filtered.map(model => {
        const product = products[model]
        return <button key={model} className="product-card" onClick={() => add(model)}
          aria-label={(replacing ? 'Replace with ' : 'Add ') + product.name + ' ' + product.type}>
          <div className="product-photo">
            <img src={productPhoto(model)} alt="" loading="lazy" draggable={false}/>
            <span className="add">{replacing ? <ArrowLeftRight size={15}/> : <Plus size={15}/>}</span>
          </div>
          <strong>{product.name}</strong>
          <span>{product.brand} · {product.type}</span>
          <small>{product.width} × {product.depth} × {product.height} cm</small>
          <span className="card-price">{pln.format(product.price)}</span>
        </button>
      })}
    </div>
    {!filtered.length && <div className="empty">
      <p>No furniture found</p>
      <button className="text-button" onClick={() => { setCategory('All'); setQuery('') }}>Clear filters</button>
    </div>}
  </>
}

function Inventory({ design, selected, select, remove, clear, show, room, toggleFixture, shopping }: Props) {
  const fixturesSection = useRef<HTMLElement>(null)
  const items = itemsIn(design.items, room)
  const builtIns = fixtureIds.filter(id => room === 'all' || fixtures[id].room === room)
  return <>
    <div className="panel-title inventory-title">
      <h3>Furniture <span>({items.length})</span></h3>
      {!!builtIns.length && <button className="text-button" onClick={() => fixturesSection.current?.scrollIntoView({ block: 'start' })}>
        Fixtures <ChevronDown size={14}/>
      </button>}
      <button className="text-button" onClick={shopping}><ShoppingBag size={15}/>Prices</button>
    </div>
    {items.map(item => {
      const product = itemProduct(item)
      const id = roomAt(item.x, item.z)!
      const price = itemPrice(item)
      return <div key={item.id} className={'item-row' + (item.id === selected?.id ? ' current' : '')}>
        <button onClick={() => select(item.id)}>
          <Thumbnail item={item}/>
          <span><strong>{product.name}</strong><span>{product.type} · {price === undefined ? 'No price' : pln.format(price)}</span>
            <small>{room === 'all' ? rooms[id].name : product.width + ' × ' + product.depth + ' cm'}</small>
          </span>
        </button>
        <IconButton icon={Trash2} label={'Remove ' + product.name} size={16} className="danger" onClick={() => remove(item.id)}/>
      </div>
    })}
    {items.length === 0 && <div className="empty"><p>No furniture here yet</p></div>}
    <button className="secondary" onClick={() => show('furniture')}><Plus size={16}/>Add furniture</button>
    {!!builtIns.length && <section ref={fixturesSection} className="fixture-list">
      <h3>Fixtures & decor</h3>
      {builtIns.map(id => <label key={id}>
        <input type="checkbox" checked={design.fixtures.includes(id)} onChange={() => toggleFixture(id)}/>
        {fixtures[id].name}
        {design.fixtures.includes(id) && design.fixturePrices[id] !== undefined && <small>{pln.format(design.fixturePrices[id])}</small>}
      </label>)}
    </section>}
    {(items.length > 0 || builtIns.some(id => design.fixtures.includes(id))) && <button className="text-button clear" onClick={clear}>
      {room === 'all' ? 'Clear all furniture & fixtures' : 'Empty this room'}
    </button>}
  </>
}

function Flooring({ finishes, change, room, design, commit }: {
  finishes: Finish[], change: Props['finish']
} & Pick<Props, 'room' | 'design' | 'commit'>) {
  const calculator = useRef<HTMLDivElement>(null)
  const tiles = Object.keys(floors) as Floor[]
  return <>
    {['Wood panels', 'Tiles'].map((name, i) => <section key={name}>
      <div className="panel-title">
        <h3>{name}</h3>
        {i === 0 && <button className="text-button" onClick={() => calculator.current?.scrollIntoView({ block: 'start' })}>
          <CalculatorIcon size={15}/>Calculate packs
        </button>}
      </div>
      <div className="floor-grid">
        {tiles.filter(id => ['stone', 'terrazzo'].includes(floors[id].map) === Boolean(i)).map(id => {
          const selected = finishes.every(f => f.floor === id)
          const { name, map, color } = floors[id]
          return <button key={id} onClick={() => change({ floor: id })} aria-pressed={selected}>
            <span className="floor-sample" style={{ backgroundColor: color, backgroundImage: `url("${floorPreview(map)}")` }}>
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
    <div ref={calculator}><Calculator room={room} design={design} commit={commit}/></div>
  </>
}

export function Panel(props: Props) {
  const { design, room, tab, show, focus } = props
  const finishes = (room === 'all' ? roomIds : [room]).map(id => design.finishes[id])
  return <aside className="panel" aria-label="Redesign">
    <div className="panel-header">
      <h2>{tab === 'replace' ? 'Replace furniture' : 'Redesign'}</h2>
      <IconButton icon={X} label="Close redesign" onClick={() => show(null)}/>
    </div>
    <nav className="tabs" aria-label="Design tools">
      {tabs.map(({ id, name, icon: Icon }) => <button key={id} aria-pressed={tab === id || (tab === 'replace' && id === 'furniture')}
        onClick={() => show(id)}><Icon size={17}/>{name}</button>)}
    </nav>
    <div className="scope">
      <select aria-label="Room to redesign" disabled={tab === 'replace'} value={room} onChange={event => focus(event.target.value as Scope)}>
        <option value="all">All rooms</option>
        {roomIds.map(id => <option key={id} value={id}>{rooms[id].name}</option>)}
      </select>
      <ChevronDown size={16}/>
    </div>
    <div className="panel-body" key={tab}>
      {(tab === 'furniture' || tab === 'replace') && <Catalog add={props.add} custom={props.custom}
        replacing={tab === 'replace' ? props.selected : undefined}/>}
      {tab === 'items' && <Inventory {...props}/>}
      {tab === 'floors' && <Flooring finishes={finishes} change={props.finish} room={room} design={design} commit={props.commit}/>}
      {tab === 'colors' && <Colors key={room} room={room} finishes={finishes} change={props.finish} faceWall={props.faceWall}/>}
    </div>
  </aside>
}
