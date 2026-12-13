import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { IconButton } from './IconButton.tsx'

const guide = [
  ['Orbit the model', 'Drag empty space'],
  ['Pan the view', 'Shift + drag or two fingers'],
  ['Zoom', 'Scroll or pinch'],
  ['Focus a room', 'Double-click its floor'],
  ['Move furniture', 'Drag in either view'],
  ['Place to 1 cm', 'Hold Alt while dragging'],
  ['Nudge 1 cm or 10 cm', 'Arrows or Shift + arrows'],
  ['Rotate by 90° or 15°', 'R or [ and ]'],
  ['Remove furniture', 'Delete or Backspace'],
  ['Undo or redo', 'Ctrl/⌘ + Z or Shift + Z'],
  ['Deselect', 'Esc'],
]

export function Help({ close }: {close: () => void}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-label="Planner controls" onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="help-content">
      <div className="panel-title"><h2>Planner controls</h2>
        <IconButton icon={X} label="Close controls" onClick={close}/>
      </div>
      <dl>{guide.map(([action, key]) => <div key={action}><dt>{action}</dt><dd>{key}</dd></div>)}</dl>
      <p>Furniture sizes show width × depth × height. Red outlines mark blocked space. In Floor plan, select an item to measure from each side’s midpoint to the next wall, fixture or furniture footprint.</p>
      <p>Dimensions are estimates from the drawing. Check clearances on site before ordering.</p>
    </div>
  </dialog>
}
