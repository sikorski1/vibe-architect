import { ArrowUpRight, Check, Copy, Palette, RotateCcw, RotateCw, Trash2, X } from 'lucide-react'
import { productPhoto, products, type Item } from '../../data/catalog.ts'
import { IconButton } from './IconButton.tsx'

interface Props {
  item: Item
  colorOpen: boolean
  toggleColor: () => void
  edit: (item: Item) => void
  remove: () => void
  duplicate: () => void
  close: () => void
}

const choices = ['#fcf9f1', '#ddc9ae', '#c39861', '#94623e', '#414341', '#7c9176', '#28584e', '#97b5c5', '#4c687f', '#b76443']

export function Inspector({ item, edit, remove, duplicate, close, colorOpen, toggleColor }: Props) {
  const product = products[item.model]
  const rotate = (by: number) => edit({ ...item, angle: (item.angle + by + 360) % 360 })
  return <section className="inspector surface" aria-label="Selected furniture">
    <div className="product-info">
      <img alt="" src={productPhoto(item.model)}/>
      <div>
        <a href={product.url} target="_blank" rel="noreferrer" title="View at IKEA Poland">{product.name}<ArrowUpRight size={14}/></a>
        <p>{product.type}</p>
        <small>{product.width} × {product.depth} × {product.height} cm</small>
      </div>
    </div>
    <div className="inspect-actions">
      <IconButton label="Rotate left" icon={RotateCcw} onClick={() => rotate(90)}/>
      <span className="angle">{(360 - item.angle) % 360}°</span>
      <IconButton label="Rotate right" icon={RotateCw} onClick={() => rotate(-90)}/>
      <div className="anchor" data-menu="color">
        <IconButton label="Furniture color" icon={Palette} aria-expanded={colorOpen} onClick={toggleColor}/>
        {colorOpen && <div className="item-colors surface">
          {choices.map(color => <button key={color} style={{ backgroundColor: color }} onClick={() => edit({ ...item, color })}
            aria-label={'Color ' + color} aria-pressed={color === item.color}>{color === item.color && <Check size={14}/>}</button>)}
          <button className="text-button" onClick={() => edit({ ...item, color: undefined })}>Use default color</button>
        </div>}
      </div>
      <IconButton label="Duplicate" icon={Copy} onClick={duplicate}/>
      <IconButton className="danger" label="Delete" icon={Trash2} onClick={remove}/>
    </div>
    <IconButton className="deselect" label="Deselect" icon={X} size={16} onClick={close}/>
  </section>
}
