import { ArrowUpRight, Calculator as CalculatorIcon } from 'lucide-react'
import type { Scope } from '../../data/apartment.ts'
import { floorOrders, lazaroUrl, packDefaults, pln, type Pack } from '../../data/budget.ts'
import type { Design } from '../../data/design.ts'
import { floors } from '../../data/finishes.ts'

interface Props {
  design: Design
  room: Scope
  commit: (design: Design) => void
}

const fields = [
  ['coverage', 'm² / pack', .01, 100, 'any'],
  ['pieces', 'Pieces / pack', 1, 1000, 1],
  ['waste', 'Waste (%)', 0, 100, .1],
  ['price', 'PLN / pack', 0, 1e8, .01],
] as const

export function Calculator({ room, design, commit }: Props) {
  return <section className="calculator">
    <h3><CalculatorIcon size={16}/>Flooring calculator</h3>
    <p className="panel-note">{room === 'all' ? 'Rooms using the same material share packs.' :
      'Room estimate only. The shopping list combines packs across rooms.'} Includes floor under furniture and fixtures.</p>
    {floorOrders(design, room).map(({ floor, pack, area, needed, order, spare, packs, pieces }) => {
      const save = (next: Pack) => commit({ ...design, packs: { ...design.packs, [floor]: next } })
      return <div key={floor} className="pack">
        <div className="panel-title">
          <strong>{floors[floor].name}</strong>
          <span>{area.toFixed(2)} m²</span>
        </div>
        {floor === 'lazaro' ? <a href={lazaroUrl} target="_blank" rel="noreferrer">Weninger · 61 × 12.2 cm <ArrowUpRight size={13}/></a>
          : <p>Estimated pack size. Check the supplier’s label.</p>}
        <div className="field-grid">
          {fields.map(([id, name, min, max, step]) => <label key={id + pack[id]}>{name}
            <input type="number" aria-label={floors[floor].name + ' ' + name} min={min} max={max} step={step}
              required={id !== 'price'} defaultValue={pack[id]} placeholder="Add price"
              onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}
              onBlur={event => {
                const input = event.target
                if (!input.validity.valid) {
                  input.value = String(pack[id] ?? '')
                  return
                }
                const value = input.value ? input.valueAsNumber : packDefaults(floor)[id]
                if (value !== pack[id]) save({ ...pack, [id]: value })
              }}/>
          </label>)}
        </div>
        <p>{needed.toFixed(2)} m² with waste · {pieces} pieces needed</p>
        <p>{order.toFixed(2)} m² ordered · {spare.toFixed(2)} m² extra</p>
        <div className="panel-title">
          <strong>{packs} {packs === 1 ? 'pack' : 'packs'} · {packs * pack.pieces} pieces</strong>
          {pack.price !== undefined && <strong>{pln.format(packs * pack.price)}</strong>}
        </div>
        {design.packs[floor] && <button className="text-button" onClick={() => save(packDefaults(floor))}>Reset pack details</button>}
      </div>
    })}
  </section>
}
