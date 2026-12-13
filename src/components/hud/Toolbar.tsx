import {
  Armchair, Bath, BedDouble, Box, Camera, Check, ChevronDown, DoorOpen, Ellipsis,
  FileDown, FileUp, FolderOpen, House, Map as MapIcon, Redo2, RotateCcw, ShoppingBag, Sofa, SquareDashed, Trees, Undo2,
} from 'lucide-react'
import { interiorArea, rooms, roomIds, type Scope } from '../../data/apartment.ts'
import { setLang, t } from '../../i18n.ts'
import type { Mode } from '../../scene/camera/View.ts'
import { useLang } from '../../useLang.ts'
import { IconButton } from './IconButton.tsx'

const icons = { all: House, living: Sofa, hall: DoorOpen, balcony: Trees, bedroom: BedDouble, bath: Bath }
const scopes: Scope[] = ['all', ...roomIds]
export type Menu = 'rooms' | 'more' | 'color' | 'lighting' | null

interface Props {
  room: Scope
  focus: (scope: Scope) => void
  mode: Mode
  setMode: (mode: Mode) => void
  menu: Menu
  setMenu: (menu: Menu) => void
  designing: boolean
  redesign: () => void
  undo?: () => void
  redo?: () => void
  snapshot: () => void
  download: () => void
  load: () => void
  reset: () => void
  empty: () => void
  layouts: () => void
  shopping: () => void
  saved: boolean
}

export function Toolbar(p: Props) {
  const lang = useLang()
  return <header className="toolbar">
    <div className="anchor" data-menu="rooms">
      <button className="project surface" aria-label={t('Choose a room')} aria-expanded={p.menu === 'rooms'}
        onClick={() => p.setMenu(p.menu === 'rooms' ? null : 'rooms')}>
        <svg className="mark" viewBox="0 0 42 42" width="36" height="36" fill="none" stroke="currentColor"
          strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.05" aria-hidden>
          <path d="M3 13 21 3l18 10v17L21 40 3 30ZM3 13l18 10 18-10M21 23v17" />
          <path d="M9 33V17l12-7 12 7v16M15 36V20l6-3.5 6 3.5v16" />
        </svg>
        <span className="identity"><strong>{t('My apartment')}</strong>
          <span><span>{p.room === 'all' ? t('All rooms') : t(rooms[p.room].name)}</span><ChevronDown size={13} /></span>
        </span>
      </button>
      {p.menu === 'rooms' && <div className="popover surface room-menu">
        {scopes.map(id => {
          const Icon = icons[id]
          return <button key={id} onClick={() => p.focus(id)} className={p.room === id ? 'chosen' : ''}>
            <Icon size={18}/><span><strong>{id === 'all' ? t('All rooms') : t(rooms[id].name)}</strong>
              <small>{id === 'all' ? t('{area} m² interior', { area: interiorArea.toFixed(1) }) : t(rooms[id].dimensions)}</small></span>
            {p.room === id && <Check size={16}/>}
          </button>
        })}
      </div>}
    </div>
    <nav className="modes surface" aria-label={t('View')}>
      <button aria-pressed={p.mode === '3d'} onClick={() => p.setMode('3d')}><Box size={17}/>{t('3D view')}</button>
      <button aria-pressed={p.mode === 'plan'} onClick={() => p.setMode('plan')}><MapIcon size={17}/>{t('Floor plan')}</button>
    </nav>
    <div className="toolbar-right">
      <div className="anchor" data-menu="more">
        <div className="actions surface">
          <IconButton label={t('Undo')} icon={Undo2} disabled={!p.undo} onClick={p.undo} />
          <IconButton label={t('Redo')} icon={Redo2} disabled={!p.redo} onClick={p.redo} />
          <span className="divider"/>
          <IconButton className="layout-button" label={t('Saved layouts')} icon={FolderOpen} onClick={p.layouts}/>
          <IconButton className="list-button" label={t('Shopping list')} icon={ShoppingBag} onClick={p.shopping}/>
          <IconButton className="camera-button" label={t('Save a photo')} icon={Camera} onClick={p.snapshot}/>
          <IconButton label={t('More options')} icon={Ellipsis} aria-expanded={p.menu === 'more'}
            onClick={() => p.setMenu(p.menu === 'more' ? null : 'more')} />
        </div>
        {p.menu === 'more' && <div className="popover surface options">
          <div className="lang-switch" role="group" aria-label={t('Language')}>
            <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
            <button type="button" aria-pressed={lang === 'pl'} onClick={() => setLang('pl')}>Polski</button>
          </div>
          <p><span className={p.saved ? 'saved' : 'unsaved'}/>{p.saved ? t('Saved on this device') : t('Local save unavailable')}</p>
          <button onClick={p.layouts}><FolderOpen size={17}/>{t('Save & compare layouts')}</button>
          <button onClick={p.shopping}><ShoppingBag size={17}/>{t('Shopping list')}</button>
          <button className="mobile-camera" onClick={p.snapshot}><Camera size={17}/>{t('Save a photo')}</button>
          <button onClick={p.download}><FileDown size={17}/>{t('Download design')}</button>
          <button onClick={p.load}><FileUp size={17}/>{t('Open design')}</button>
          <hr/>
          <button onClick={p.empty}><SquareDashed size={17}/>{t('Start empty')}</button>
          <button onClick={p.reset}><RotateCcw size={17}/>{t('Start furnished')}</button>
        </div>}
      </div>
      {!p.designing && <button className="primary redesign" onClick={p.redesign}><Armchair size={18}/>{t('Redesign')}</button>}
    </div>
  </header>
}
