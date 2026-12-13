import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Viewport } from './components/planner/Viewport.tsx'
import { Layouts } from './components/planner/Layouts.tsx'
import { Shopping } from './components/planner/Shopping.tsx'
import { CustomItem, Position } from './components/planner/ItemForms.tsx'
import { MiniMap } from './components/floor-plan/Plan.tsx'
import { Toolbar, type Menu } from './components/hud/Toolbar.tsx'
import { Looks, StudioTools } from './components/hud/StudioTools.tsx'
import { Inspector } from './components/hud/Inspector.tsx'
import { Help } from './components/hud/Help.tsx'
import { Panel, type Tab } from './components/redesign/Panel.tsx'
import { fixtures, roomAt, type Scope, type FixtureId } from './data/apartment.ts'
import { itemProduct, type Item } from './data/catalog.ts'
import { applyFinish, emptyDesign, historyReducer, initialDesign, itemsIn, parseDesign, storageKey, type Action, type Design, type History } from './data/design.ts'
import { findSpace, placementIssue } from './data/placement.ts'
import type { Apartment, SceneState } from './scene/Apartment.ts'
import type { Mode } from './scene/camera/View.ts'
import type { LightMode } from './scene/lighting/studio.ts'
import type { WallMode } from './scene/rooms/walls.ts'
import { t, translateIssue } from './i18n.ts'
import { useLang } from './useLang.ts'
import './App.css'
import './components/redesign/Panel.css'
import './components/planner/Planning.css'

type Modal = 'layouts' | 'shopping' | 'custom' | 'edit-custom' | 'position' | 'help'

const orientationKey = storageKey + '.balcony'

function loadHistory(): History {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) return { past: [], design: parseDesign(saved), future: [] }
  } catch {
    // A private browsing context can disable storage.
  }
  return { past: [], design: initialDesign, future: [] }
}

function App() {
  const [history, setHistory] = useState(loadHistory)
  const { design, past, future } = history
  const [mode, setMode] = useState<Mode>('3d')
  const [room, setRoom] = useState<Scope>('all')
  const [walls, setWalls] = useState<WallMode>('cutaway')
  const [light, setLight] = useState<LightMode>('studio')
  const [orientation, setOrientation] = useState(() => {
    try {
      const value = Number(localStorage.getItem(orientationKey))
      if ([90, 180, 270].includes(value)) return value
    } catch { /* Still allow adjusting the preview in private browsing. */ }
    return 0
  })
  const [snap, setSnap] = useState(true)
  const [dimensions, setDimensions] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const [menu, setMenu] = useState<Menu>(null)
  const [tab, setTab] = useState<Tab | null>(null)
  const [modal, setModal] = useState<Modal | null>(null)
  const [message, setMessage] = useState('')
  const [saved, setSaved] = useState(true)
  const lang = useLang()
  const file = useRef<HTMLInputElement>(null)
  const editor = useRef<Apartment>(null)
  const timer = useRef<number>(0)
  const item = design.items.find(i => i.id === selected)
  const state: SceneState = { design, mode, room, walls, light, orientation, snap, selected, dimensions, lang }

  function commit(action: Action) {
    const next = historyReducer(history, action)
    if (history === next) return
    setHistory(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next.design))
      setSaved(true)
    } catch { setSaved(false) }
  }

  function notice(text: string) {
    window.clearTimeout(timer.current)
    setMessage(text)
    timer.current = window.setTimeout(() => setMessage(''), 2400)
  }

  function show(dialog: Modal | null) {
    setMenu(null)
    setModal(dialog)
  }

  function select(id: string | null) {
    if (tab === 'replace' && selected !== id) setTab('furniture')
    setSelected(id)
    setMenu(null)
  }

  function focus(id: Scope) {
    select(null)
    if (room === id) editor.current?.reset()
    setRoom(id)
  }

  function move(candidate: Item) {
    const current = design.items.find(i => i.id === candidate.id)
    if (!current || (current.x === candidate.x && current.z === candidate.z && current.angle === candidate.angle &&
      current.color === candidate.color && current.model === candidate.model && current.price === candidate.price &&
      current.custom === candidate.custom)) return
    const reason = placementIssue(candidate, design.items, design.fixtures)
    if (reason) return notice(candidate.angle !== current.angle ? reason + '. Move the item before rotating.' : reason)
    if (room !== 'all' && roomAt(candidate.x, candidate.z) !== room) setRoom('all')
    commit({ ...design, items: design.items.map(i => i.id === candidate.id ? candidate : i) })
  }

  function place(model: Item['model'], source?: Item): string | undefined {
    const name = itemProduct({ model, custom: source?.custom }).name
    const swap = item && ((tab === 'replace' && !source?.id) || modal === 'edit-custom')
    if (swap) {
      const { id, x, z, angle } = item
      const next = { ...source, id, model, x, z, angle }
      const reason = placementIssue(next, design.items, design.fixtures)
      if (reason) return name + ' won’t fit here. ' + reason + '.'
      move(next)
      if (tab === 'replace') setTab(null)
    } else {
      if (design.items.length >= 250) return 'This layout already has 250 items.'
      const position = findSpace(design.items, model, room, source, design.fixtures)
      if (!position) return 'No space for ' + name + '. Move or remove furniture first.'
      const id = crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
      commit({ ...design, items: [...design.items, { ...position, id }] })
      select(id)
      editor.current?.reset()
    }
    if (window.matchMedia('(max-width: 860px)').matches) setTab(null)
  }

  function add(model: Item['model'], source?: Item) {
    const error = place(model, source)
    if (error) notice(error)
  }

  function toggleFixture(id: FixtureId) {
    const active = design.fixtures.includes(id)
    const next = active ? design.fixtures.filter(value => value !== id) : [...design.fixtures, id]
    if (!active) {
      const blocked = design.items.find(i => placementIssue(i, design.items, next))
      if (blocked) return notice('Move ' + itemProduct(blocked).name + ' before restoring ' + fixtures[id].name + '.')
    }
    commit({ ...design, fixtures: next })
  }

  function remove(id: string) {
    commit({ ...design, items: design.items.filter(i => i.id !== id) })
    if (id === selected) select(null)
  }

  function clear() {
    const removeItems = itemsIn(design.items, room)
    commit({ ...design, items: design.items.filter(i => !removeItems.includes(i)),
      fixtures: design.fixtures.filter(id => room !== 'all' && fixtures[id].room !== room) })
    select(null)
    notice('Furniture and fixtures cleared. Undo to restore.')
  }

  function openLayout(next: Design) {
    commit(next)
    show(null)
    setTab(null)
    focus('all')
    setWalls('cutaway')
    if (next === initialDesign || next === emptyDesign) setLight('studio')
    const label = next === emptyDesign ? 'Empty apartment' : next === initialDesign ? 'Furnished apartment' : 'Layout opened'
    notice(next === design ? label : label + '. Undo to restore.')
  }

  function travel(action: 'undo' | 'redo') {
    commit(action)
    select(null)
  }

  function cycleWalls() {
    const next = walls === 'cutaway' ? 'full' : walls === 'full' ? 'low' : 'cutaway'
    setWalls(next)
    notice({ full: 'Full walls', low: 'Low walls', cutaway: 'Cutaway walls' }[next])
  }

  function download() {
    setMenu(null)
    const link = document.createElement('a')
    link.download = t('My apartment') + '.json'
    link.href = URL.createObjectURL(new Blob([JSON.stringify(design, null, 2)], { type: 'application/json' }))
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 5000)
  }

  async function load(data: File) {
    try {
      const loaded = parseDesign(await data.text())
      openLayout(loaded)
    } catch { notice('Could not open this design. Choose a valid apartment file.') }
  }

  const keydown = useEffectEvent((event: KeyboardEvent) => {
    if (modal || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
    const key = event.key.toLowerCase()
    const command = event.metaKey || event.ctrlKey
    if (command && (key === 'z' || key === 'y')) {
      event.preventDefault()
      travel(key === 'y' || event.shiftKey ? 'redo' : 'undo')
    } else if (command) return
    else if (key === 'escape') {
      if (menu) setMenu(null)
      else if (tab === 'replace') setTab(null)
      else if (item) select(null)
      else if (tab) setTab(null)
      else focus('all')
    } else if (key === '?') show('help')
    else if (item) {
      const step = event.shiftKey ? .1 : .01
      if (key === 'backspace' || key === 'delete') remove(item.id)
      else if (key === 'r' || key === '[' || key === ']') {
        move({ ...item, angle: (item.angle + (key === 'r' ? -90 : key === '[' ? 15 : -15) + 360) % 360 })
      } else if (key.startsWith('arrow')) {
        // Use the nearest plan axis to the arrow even after orbiting the model.
        const yaw = editor.current?.view.yaw ?? 0
        const axis = ['arrowright', 'arrowdown', 'arrowleft', 'arrowup'].indexOf(key)
        const angle = (axis - Math.round(2 * yaw / Math.PI)) * Math.PI / 2
        const dx = Math.round(Math.cos(angle)) * step
        const dz = Math.round(Math.sin(angle)) * step
        move({ ...item, x: +(item.x + dx).toFixed(3), z: +(item.z + dz).toFixed(3) })
      } else return
      event.preventDefault()
    }
  })

  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (!(event.target as Element).closest('[data-menu]')) setMenu(null)
    }
    const handle = (event: KeyboardEvent) => keydown(event)
    document.addEventListener('pointerdown', closeOutside)
    window.addEventListener('keydown', handle)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      window.removeEventListener('keydown', handle)
      window.clearTimeout(timer.current)
    }
  }, [])

  return <div className={'app' + (tab ? ' designing' : '')}>
    <main className="workspace">
      <Viewport editor={editor} state={state} events={{ select, focus, move, notice }}/>
      <Toolbar room={room} focus={focus} mode={mode} setMode={setMode} menu={menu} setMenu={setMenu}
        designing={!!tab} redesign={() => setTab('furniture')} saved={saved}
        undo={past.length ? () => travel('undo') : undefined}
        redo={future.length ? () => travel('redo') : undefined}
        snapshot={() => { setMenu(null); editor.current?.photo() }}
        download={download} load={() => { setMenu(null); file.current?.click() }}
        layouts={() => show('layouts')} shopping={() => show('shopping')}
        empty={() => openLayout(emptyDesign)} reset={() => openLayout(initialDesign)}/>
      {mode === '3d' && <MiniMap design={design} room={room} onClick={() => setMode('plan')}/>}
      <StudioTools state={state} menu={menu} setMenu={setMenu} setLight={setLight}
        setOrientation={direction => {
          setOrientation(direction)
          try { localStorage.setItem(orientationKey, String(direction)) } catch { setSaved(false) }
        }}
        toggleSnap={() => { setSnap(!snap); notice(snap ? 'Snapping off · 1 cm movement' : 'Snap to walls and furniture') }}
        walls={cycleWalls} measure={() => setDimensions(!dimensions)}
        zoom={rate => editor.current?.zoom(rate)} fit={() => editor.current?.reset()} help={() => show('help')}/>
      <div className="bottom-dock">
        {item ? <Inspector item={item} colorOpen={menu === 'color'} toggleColor={() => setMenu(menu === 'color' ? null : 'color')}
          position={() => show('position')} replace={() => setTab('replace')}
          edit={move} remove={() => remove(item.id)} duplicate={() => add(item.model, item)} close={() => select(null)}/>
        : <Looks finishes={design.finishes} room={room} choose={look => commit(applyFinish(design, room, look))}
          colors={() => setTab('colors')} floors={() => setTab('floors')}/>}
      </div>
      {message && <div role="status" className="toast">{translateIssue(message)}</div>}
    </main>
    {tab && <Panel tab={tab} show={setTab} room={room} focus={focus} design={design}
      selected={item} select={id => { select(id); if (matchMedia('(max-width: 860px)').matches) setTab(null) }}
      add={add} custom={() => show('custom')} shopping={() => show('shopping')} remove={remove} toggleFixture={toggleFixture}
      commit={commit} faceWall={yaw => {
        setMode('3d')
        setWalls('cutaway')
        requestAnimationFrame(() => editor.current?.faceWall(yaw))
      }}
      finish={patch => commit(applyFinish(design, room, patch))} clear={clear}/>}
    <input ref={file} type="file" hidden accept="application/json,.json"
      onChange={event => {
        const data = event.target.files?.[0]
        if (data) void load(data)
        event.target.value = ''
      }}/>
    {modal === 'help' && <Help close={() => show(null)}/>}
    {modal === 'layouts' && <Layouts design={design} close={() => show(null)} open={openLayout}/>}
    {modal === 'shopping' && <Shopping design={design} commit={commit} close={() => show(null)}/>}
    {modal === 'position' && item && <Position item={item} design={design} close={() => show(null)}
      editCustom={() => show('edit-custom')} apply={next => { move(next); show(null) }}/>}
    {(modal === 'custom' || modal === 'edit-custom') && <CustomItem
      item={modal === 'edit-custom' ? item : undefined} replacing={tab === 'replace' ? item : undefined}
      close={() => show(null)} apply={next => place('custom', next)}/>}
  </div>
}

export default App
