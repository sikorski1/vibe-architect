import { useState } from 'react'
import { ArrowUpRight, Pencil } from 'lucide-react'
import { itemProduct, products, shapes, type CustomProduct, type Item } from '../../data/catalog.ts'
import { pln } from '../../data/budget.ts'
import type { Design } from '../../data/design.ts'
import { directions, placementIssue, positionFromWall, wallDistance, type Side } from '../../data/placement.ts'
import { t, translateIssue } from '../../i18n.ts'
import { PlanDrawing } from '../floor-plan/Plan.tsx'
import { Thumbnail } from '../hud/Inspector.tsx'
import { Dialog } from './Dialog.tsx'

function Price({ item }: {item?: Item}) {
  const standard = item && item.model !== 'custom' ? products[item.model].price : undefined
  return <label>{t('Unit price (PLN)')}
    <input name="price" type="number" step=".01" min={0} max={1e8} defaultValue={item?.price ?? standard}
      placeholder={standard === undefined ? t('Optional') : pln.format(standard)}/>
  </label>
}

interface CustomProps {
  item?: Item
  replacing?: Item
  close: () => void
  apply: (next: Item) => string | undefined
}

export function CustomItem({ item, replacing, close, apply }: CustomProps) {
  const product = item?.custom
  const [shape, setShape] = useState<CustomProduct['type']>(product?.type ?? 'Block')
  const [error, setError] = useState('')
  return <Dialog title={t(item ? 'Edit custom furniture' : 'Custom furniture')} close={close}>
    <p className="dialog-note">{replacing ? t('Replace {name} at the same center and angle.', { name: itemProduct(replacing).name }) :
      t('Use outside measurements in centimeters. The 3D shape is a scale preview.')}</p>
    <form className="item-form" onSubmit={event => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const name = String(data.get('name')).trim()
      const url = String(data.get('url')).trim()
      if (!name) return setError('Enter an item name.')
      if (url && (!/^https?:\/\//i.test(url) || !URL.canParse(url))) return setError('Use a link starting with https:// or http://.')
      const custom = {
        name, url, type: shape, brand: String(data.get('brand')).trim(),
        width: Number(data.get('width')), depth: Number(data.get('depth')), height: Number(data.get('height')),
      }
      const price = data.get('price') ? Number(data.get('price')) : undefined
      const problem = apply({ id: '', x: 0, z: 0, angle: 0, ...item, model: 'custom', custom, price })
      if (problem) setError(problem)
      else close()
    }}>
      <label>{t('Item name')}<input name="name" required maxLength={60} defaultValue={product?.name} placeholder={t('e.g. Oak desk')}/></label>
      <div className="field-grid">
        <label>{t('Brand')}<input name="brand" maxLength={40} defaultValue={product?.brand} placeholder={t('Optional')}/></label>
        <label>{t('Shape')}<select name="shape" value={shape} onChange={event => setShape(event.target.value as CustomProduct['type'])}>
          {shapes.map(type => <option key={type} value={type}>{t(type)}</option>)}
        </select></label>
      </div>
      <div className="field-grid sizes">
        {(['width', 'depth', 'height'] as const).map(field => <label key={field}>{t(field === 'width' ? 'Width (cm)' : field === 'depth' ? 'Depth (cm)' : 'Height (cm)')}
          <input type="number" name={field} required min={.1} step=".1" max={field === 'height' ? 265 : 1200}
            defaultValue={product?.[field]} placeholder={field === 'width' ? '120' : field === 'depth' ? '60' : shape === 'Rug' ? '1' : '75'}/>
        </label>)}
      </div>
      <Price item={item}/>
      <label>{t('Product link')}<input name="url" type="url" placeholder="https://" defaultValue={product?.url}/></label>
      {error && <p className="form-error" role="alert">{translateIssue(error)}</p>}
      <button type="submit" className="primary">{t(item ? 'Save changes' : replacing ? 'Replace furniture' : 'Add furniture')}</button>
    </form>
  </Dialog>
}

const sides = Object.keys(directions) as Side[]
const opposite = { Left: 'Right', Right: 'Left', Top: 'Bottom', Bottom: 'Top' } as const

interface PositionProps {
  item: Item
  design: Design
  apply: (next: Item) => void
  editCustom: () => void
  close: () => void
}

export function Position({ item, design, apply, editCustom, close }: PositionProps) {
  const product = itemProduct(item)
  const [gaps, setGaps] = useState<Partial<Record<Side, string>>>({})
  const [angle, setAngle] = useState<string>()
  let next = { ...item, angle: angle ? (360 - Number(angle)) % 360 : item.angle }
  // Crossing a step in the floor plan can change the reference wall on the other axis.
  const offsets = sides.filter(side => gaps[side])
  for (let pass = 0; pass < offsets.length; pass++) {
    for (const side of offsets) next = positionFromWall(next, side, Number(gaps[side]))
  }
  const missed = sides.some(side => gaps[side] && Math.abs(wallDistance(next, side) * 100 - Number(gaps[side])) > .001)
  const issue = placementIssue(next, design.items, design.fixtures) ||
    (missed ? 'These distances cannot be reached together. Check the nearest partition.' : null)
  const preview = { ...design, items: design.items.map(i => i.id === item.id ? next : i) }
  return <Dialog title={t('Position & price')} close={close}>
    <div className="item-summary">
      <Thumbnail item={item}/>
      <div><strong>{product.name}</strong>
        <p>{t(product.type)} · {product.width} × {product.depth} × {product.height} cm</p>
      </div>
      {item.custom ? <button className="text-button" onClick={editCustom}><Pencil size={14}/>{t('Edit size')}</button> :
        <a href={product.url} target="_blank" rel="noreferrer">{product.brand}<ArrowUpRight size={14}/></a>}
    </div>
    <form className="item-form" onSubmit={event => {
      event.preventDefault()
      if (issue) return
      const price = new FormData(event.currentTarget).get('price')
      const standard = item.model === 'custom' ? undefined : products[item.model].price
      apply({ ...next, price: price && Number(price) !== standard ? Number(price) : undefined })
    }}>
      <div className="position-plan">
        <PlanDrawing design={preview} selected={item.id}/>
      </div>
      <p className="dialog-note">{t('Set one gap per axis from the nearest wall or partition in this plan. Furniture and radiators still need clearance.')}</p>
      <div className="field-grid">
        {sides.map(side => <label key={side}>{t(side + ' wall (cm)')}
          <input type="number" min={0} max={1200} required step="any"
            value={gaps[side] ?? +(wallDistance(next, side) * 100).toFixed(2)}
            onChange={event => setGaps({ ...gaps, [side]: event.target.value, [opposite[side]]: undefined })}/>
        </label>)}
        <label>{t('Clockwise angle (°)')}
          <input type="number" min="0" max="360" step="1" value={angle ?? (360 - item.angle) % 360}
            onChange={event => setAngle(event.target.value)} required/>
        </label>
        <Price item={item}/>
      </div>
      {issue && <p className="form-error" role="alert">{translateIssue(issue)}</p>}
      <button type="submit" className="primary" disabled={!!issue}>{t('Apply changes')}</button>
    </form>
  </Dialog>
}
