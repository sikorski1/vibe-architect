import { ArrowLeftRight, ArrowUpRight, Box, Check, Copy, Palette, RotateCcw, RotateCw, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { pln } from '../../data/budget.ts'
import { itemPrice, itemProduct, productPhoto, type Item } from '../../data/catalog.ts'
import { t } from '../../i18n.ts'
import { IconButton } from './IconButton.tsx'

interface Props {
  item: Item
  colorOpen: boolean
  toggleColor: () => void
  edit: (item: Item) => void
  remove: () => void
  duplicate: () => void
  position: () => void
  replace: () => void
  close: () => void
}

const choices = ['#fcf9f1', '#ddc9ae', '#c39861', '#94623e', '#414341', '#7c9176', '#28584e', '#97b5c5', '#4c687f', '#b76443']

export function Thumbnail({ item }: {item: Item}) {
  return item.model === 'custom' ? <span className="custom-photo"><Box size={25}/></span> :
    <img alt="" src={productPhoto(item.model)}/>
}

export function Inspector({ item, edit, remove, duplicate, close, colorOpen, toggleColor, position, replace }: Props) {
  const product = itemProduct(item)
  const price = itemPrice(item)
  const rotate = (by: number) => edit({ ...item, angle: (item.angle + by + 360) % 360 })
  return <section className="inspector surface" aria-label={t('Selected furniture')}>
    <div className="product-info">
      <Thumbnail item={item}/>
      <div>
        {product.url ? <a href={product.url} target="_blank" rel="noreferrer" title={t('View at {brand}', { brand: product.brand || t('store') })}>
          <strong>{product.name}</strong><ArrowUpRight size={14}/></a> : <strong>{product.name}</strong>}
        <button className="item-price" onClick={position}>{price === undefined ? t('Set price') : pln.format(price)}</button>
        <small>{product.width} × {product.depth} × {product.height} cm</small>
      </div>
    </div>
    <div className="inspect-actions">
      <IconButton label={t('Position & price')} icon={SlidersHorizontal} onClick={position}/>
      <IconButton label={t('Replace furniture')} icon={ArrowLeftRight} onClick={replace}/>
      <IconButton label={t('Rotate left')} icon={RotateCcw} onClick={() => rotate(90)}/>
      <button className="angle" onClick={position} title={t('Set angle')}>{(360 - item.angle) % 360}°</button>
      <IconButton label={t('Rotate right')} icon={RotateCw} onClick={() => rotate(-90)}/>
      <div className="anchor" data-menu="color">
        <IconButton label={t('Furniture color')} icon={Palette} aria-expanded={colorOpen} onClick={toggleColor}/>
        {colorOpen && <div className="item-colors surface">
          {choices.map(color => <button key={color} style={{ backgroundColor: color }} onClick={() => edit({ ...item, color })}
            aria-label={t('Color {color}', { color })} aria-pressed={color === item.color}>{color === item.color && <Check size={14}/>}</button>)}
          <button className="text-button" onClick={() => edit({ ...item, color: undefined })}>{t('Use default color')}</button>
        </div>}
      </div>
      <IconButton label={t('Duplicate')} icon={Copy} onClick={duplicate}/>
      <IconButton className="danger" label={t('Delete')} icon={Trash2} onClick={remove}/>
    </div>
    <IconButton className="deselect" label={t('Deselect')} icon={X} size={16} onClick={close}/>
  </section>
}
