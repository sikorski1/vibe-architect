import { t } from '../../i18n.ts'
import { Dialog } from '../planner/Dialog.tsx'

const guide = [
  ['Orbit the model', 'Drag empty space'],
  ['Pan the view', 'Shift + drag or two fingers'],
  ['Zoom', 'Scroll or pinch'],
  ['Focus a room', 'Double-click its floor'],
  ['Move furniture', 'Drag in either view'],
  ['Snap to walls and furniture', 'Magnet in view controls'],
  ['Bypass snapping for 1 cm moves', 'Alt + drag'],
  ['Set wall gaps, angle or price', 'Select item, then sliders'],
  ['Change a single wall', 'Colors, then choose a room'],
  ['Nudge 1 cm or 10 cm', 'Arrows or Shift + arrows'],
  ['Rotate by 90° or 15°', 'R or [ and ]'],
  ['Remove furniture', 'Delete or Backspace'],
  ['Undo or redo', 'Ctrl/⌘ + Z or Shift + Z'],
  ['Deselect', 'Esc'],
]

export function Help({ close }: {close: () => void}) {
  return <Dialog title={t('Planner controls')} close={close} className="help-dialog">
    <div className="help-content">
      <dl>{guide.map(([action, key]) => <div key={action}><dt>{t(action)}</dt><dd>{t(key)}</dd></div>)}</dl>
      <p>{t('Furniture sizes show width × depth × height. Red outlines mark blocked space. In Floor plan, select an item to measure from each side’s midpoint to the next wall, fixture or furniture footprint.')}</p>
      <p>{t('Dimensions are estimates from the drawing. Check clearances on site before ordering.')}</p>
    </div>
  </Dialog>
}
