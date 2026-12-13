import { useState } from 'react'
import { Armchair, FolderOpen, Save, SquareDashed, Trash2 } from 'lucide-react'
import { roomIds, rooms } from '../../data/apartment.ts'
import { pln, shoppingList } from '../../data/budget.ts'
import { emptyDesign, initialDesign, parseDesign, storageKey, type Design } from '../../data/design.ts'
import { floors, paintSurfaces, wallColor } from '../../data/finishes.ts'
import { PlanDrawing } from '../floor-plan/Plan.tsx'
import { IconButton } from '../hud/IconButton.tsx'
import { Dialog } from './Dialog.tsx'

const key = storageKey + '.layouts'
type Saved = { name: string, design: Design }

function readLayouts(): Saved[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(data)) return []
    return data.flatMap(entry => {
      try {
        if (typeof entry.name === 'string' && entry.name) {
          return [{ name: entry.name, design: parseDesign(JSON.stringify(entry.design)) }]
        }
      } catch { /* An invalid snapshot must not block other layouts. */ }
      return []
    })
  } catch { return [] }
}

function Summary({ design }: { design: Design }) {
  const { total, missing } = shoppingList(design)
  return <>
    <PlanDrawing design={design}/>
    <div className="layout-total">
      <strong>{pln.format(total)}</strong>
      <span>{missing ? 'Subtotal · ' + missing + ' unpriced' : 'Total'}</span>
    </div>
    <p>{design.items.length} movable · {design.fixtures.length} fixtures</p>
    <div className="layout-finishes">
      {roomIds.map(id => {
        const f = design.finishes[id]
        const colors = new Set(paintSurfaces[id].map(s => wallColor(f, s.side)))
        return <div key={id}>
          <div className="color-dots">
            {Array.from(colors, color => <span key={color} title={color} style={{ backgroundColor: color }}/>)}
          </div>
          <strong>{rooms[id].name}</strong>
          <span>{floors[f.floor].name}</span>
        </div>
      })}
    </div>
  </>
}

interface Props {
  design: Design
  close: () => void
  open: (design: Design) => void
}

export function Layouts({ design, close, open }: Props) {
  const [saved, setSaved] = useState(readLayouts)
  const [left, setLeft] = useState('')
  const [right, setRight] = useState(() => saved[0]?.name ?? '')
  const [deleting, setDeleting] = useState('')
  const [error, setError] = useState('')
  const layouts = [{ name: '', design }, ...saved]
  function store(next: Saved[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setSaved(next)
      setDeleting('')
      setError('')
      return true
    } catch {
      setError('Storage unavailable or full. Download your current design from More options.')
      return false
    }
  }

  return <Dialog title="Layouts" className="layouts" close={close}>
    <div className="start-modes">
      <button className="secondary" onClick={() => open(emptyDesign)}><SquareDashed size={17}/>Start empty</button>
      <button className="secondary" onClick={() => open(initialDesign)}><Armchair size={17}/>Start furnished</button>
    </div>
    <p className="dialog-note">Starting a layout replaces the current draft. Save a copy first to keep it on this device.</p>
    <form className="save-layout" onSubmit={event => {
      event.preventDefault()
      const form = event.currentTarget
      const name = String(new FormData(form).get('name')).trim()
      if (!name || name.toLowerCase() === 'current draft') return setError('Give this layout a name.')
      if (saved.some(entry => entry.name.toLowerCase() === name.toLowerCase())) return setError('Choose a different name. The original layout is saved.')
      if (!store([{ name, design }, ...saved])) return
      form.reset()
      setLeft('')
      setRight(name)
    }}>
      <input name="name" aria-label="Layout name" placeholder="Name this layout" required maxLength={54}/>
      <button type="submit" className="primary"><Save size={16}/>Save copy</button>
    </form>
    {error && <p role="alert" className="form-error">{error}</p>}
    <div className="comparison-title">
      <h3>Compare layouts</h3><span>{saved.length} saved</span>
    </div>
    {!saved.length && <p className="dialog-note">Save a copy, then change furniture or finishes to compare both versions here.</p>}
    <div className={'comparison' + (!saved.length ? ' single' : '')}>
      {(saved.length ? [left, right] : [left]).map((name, i) => {
        const entry = layouts.find(l => l.name === name) ?? layouts[0]
        return <section key={i}>
          <select value={name} aria-label={i ? 'Second layout' : 'First layout'} onChange={event => {
            setDeleting('')
            if (i) setRight(event.target.value)
            else setLeft(event.target.value)
          }}>
            {layouts.map(l => <option key={l.name} value={l.name}>{l.name || 'Current draft'}</option>)}
          </select>
          <Summary design={entry.design}/>
          {name && (deleting === name ? <div className="layout-actions">
            <button className="text-button danger" onClick={() => {
              if (!store(saved.filter(entry => entry.name !== name))) return
              if (left === name) setLeft('')
              if (right === name) setRight(saved.find(entry => entry.name !== name)?.name ?? '')
            }}>Delete copy</button>
            <button className="text-button" onClick={() => setDeleting('')}>Cancel</button>
          </div> : <div className="layout-actions">
            <button className="secondary" onClick={() => open(entry.design)}><FolderOpen size={15}/>Open</button>
            <IconButton icon={Trash2} label={'Delete ' + name} onClick={() => setDeleting(name)} className="danger" size={16}/>
          </div>)}
        </section>
      })}
    </div>
  </Dialog>
}
