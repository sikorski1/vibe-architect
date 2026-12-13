import { Check, Crosshair, Grid2X2, LampDesk, Layers2, Magnet, Minus, Mouse, Palette, Plus, Ruler, Sun, Sunrise, Sunset } from 'lucide-react'
import { roomIds, type Scope } from '../../data/apartment.ts'
import type { Design } from '../../data/design.ts'
import { looks, roomFinish, type Look } from '../../data/finishes.ts'
import type { SceneState } from '../../scene/Apartment.ts'
import { lighting, type LightMode } from '../../scene/lighting/studio.ts'
import type { Menu } from './Toolbar.tsx'
import { IconButton } from './IconButton.tsx'

interface ToolsProps {
  state: SceneState
  menu: Menu
  setMenu: (menu: Menu) => void
  setLight: (mode: LightMode) => void
  setOrientation: (orientation: number) => void
  toggleSnap: () => void
  walls: () => void
  zoom: (rate: number) => void
  fit: () => void
  measure: () => void
  help: () => void
}

const icons = { studio: LampDesk, morning: Sunrise, afternoon: Sun, evening: Sunset }

export function StudioTools({ state, menu, setMenu, setLight, setOrientation, toggleSnap, walls, zoom, fit, measure, help }: ToolsProps) {
  const plan = state.mode === 'plan'
  const wallTitle = { cutaway: 'Show full walls', full: 'Lower walls', low: 'Show cutaway walls' }
  return <>
    <nav className="view-tools surface" aria-label="View controls">
      <div className="anchor" data-menu="lighting">
        <IconButton label="Lighting" icon={state.light === 'studio' ? Sun : icons[state.light]}
          aria-expanded={menu === 'lighting'} aria-pressed={state.light !== 'studio'}
          onClick={() => setMenu(menu === 'lighting' ? null : 'lighting')}/>
        {menu === 'lighting' && <section className="sunlight surface">
          <h3>Lighting</h3>
          {(Object.keys(lighting) as LightMode[]).map(id => {
            const Icon = icons[id]
            return <button key={id} aria-pressed={state.light === id} onClick={() => setLight(id)}>
              <Icon size={17}/>{lighting[id].name}{state.light === id && <Check size={16}/>}
            </button>
          })}
          <label>Balcony faces
            <select value={state.orientation} onChange={event => setOrientation(Number(event.target.value))}>
              <option value="0">West</option><option value="90">North</option>
              <option value="180">East</option><option value="270">South</option>
            </select>
          </label>
          <p>Approximate sunlight through the windows. Studio uses even lighting.</p>
        </section>}
      </div>
      <IconButton label="Magnetic snapping" icon={Magnet} aria-pressed={state.snap} onClick={toggleSnap}/>
      {plan
        ? <IconButton label="Show measurements" icon={Ruler} onClick={measure} aria-pressed={state.dimensions}/>
        : <IconButton label={wallTitle[state.walls]} icon={Layers2} onClick={walls} aria-pressed={state.walls !== 'cutaway'}/>}
      <span className="divider"/>
      <IconButton label="Zoom in" icon={Plus} onClick={() => zoom(1.2)}/>
      <IconButton label="Zoom out" icon={Minus} onClick={() => zoom(1 / 1.2)}/>
      <IconButton label="Reset view" icon={Crosshair} onClick={fit}/>
    </nav>
    <div className="helper">
      <div className="hints surface"><Mouse size={14} />{plan ? 'Drag to pan' : 'Drag to orbit'}<span className="divider"/>Scroll to zoom</div>
      <button className="help surface" aria-label="Controls" title="Controls" onClick={help}>?</button>
    </div>
  </>
}

interface LooksProps {
  finishes: Design['finishes']
  room: Scope
  choose: (look: Look) => void
  colors: () => void
  floors: () => void
}

export function Looks({ finishes, room, choose, colors, floors }: LooksProps) {
  const ids = room === 'all' ? roomIds : [room]
  return <nav className="looks surface" aria-label="Color palettes">
    <div className="preset-scroll">
      {looks.map(look => {
        const current = ids.every(id => {
          const f = finishes[id]
          const preset = roomFinish(look, id)
          return !Object.keys(f.walls ?? {}).length && f.accent === preset.accent && f.wall === preset.wall && f.wood === preset.wood &&
            f.floor === preset.floor && f.fabric === preset.fabric && f.direction === preset.direction
        })
        return <button key={look.id} onClick={() => choose(look)} aria-pressed={current}
          title={'Apply ' + look.name + (room === 'all' ? ' to all rooms' : ' to this room')}>
          <span className="preset-image">
            <img src={new URL(`../../resources/looks/${look.id}.webp`, import.meta.url).href} draggable={false} alt=""/>
            {current && <span className="tick"><Check size={12} strokeWidth={2.5}/></span>}
          </span>
          {look.name}
        </button>
      })}
    </div>
    <div className="shortcuts">
      <IconButton icon={Palette} label="Edit colors" onClick={colors}/>
      <IconButton icon={Grid2X2} label="Change flooring" onClick={floors}/>
    </div>
  </nav>
}
