import { useState } from 'react'
import { ArrowUpRight, Download, RotateCcw } from 'lucide-react'
import { lineTotal, pln, priceDate, setPrice, shoppingCSV, shoppingList, type Line } from '../../data/budget.ts'
import type { Design } from '../../data/design.ts'
import { phrase, t } from '../../i18n.ts'
import { useLang } from '../../useLang.ts'
import { Dialog } from './Dialog.tsx'
import { IconButton } from '../hud/IconButton.tsx'

interface Props {
  design: Design
  commit: (design: Design) => void
  close: () => void
}

function CostRow({ line, update }: { line: Line, update: (price?: number) => void }) {
  const total = lineTotal(line)
  return <div className="cost-row">
    <div className="cost-item">
      {line.url ? <a href={line.url} target="_blank" rel="noreferrer">
        {line.name}<ArrowUpRight size={14}/></a> : <strong>{line.name}</strong>}
      <p>{[line.brand, line.detail].filter(Boolean).join(' · ')}</p>
    </div>
    <span className="quantity">× {line.quantity}</span>
    <div className="price-input">
      <input type="number" step=".01" min="0" max="100000000" placeholder={t('Add price')}
        aria-label={t('{name} unit price in PLN', { name: line.name })} key={line.price ?? 'unpriced'} defaultValue={line.price}
        onKeyDown={event => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
        onBlur={event => {
          const input = event.target
          const price = input.value ? input.valueAsNumber : undefined
          if (!input.validity.valid || price === line.price || (price === undefined && !line.override && line.defaultPrice !== undefined)) {
            input.value = String(line.price ?? '')
            return
          }
          update(price === line.defaultPrice ? undefined : price)
        }}/>
      {line.override && line.defaultPrice !== undefined && <IconButton icon={RotateCcw} size={14}
        label={t('Restore {name} price', { name: line.name })} onClick={() => update()}/>}
    </div>
    <strong>{total === undefined ? '—' : pln.format(total)}</strong>
  </div>
}

export function Shopping({ design, commit, close }: Props) {
  const lang = useLang()
  const { furniture, fittings, flooring, total, missing } = shoppingList(design)
  const [unpriced, setUnpriced] = useState(false)
  const sections = [['Furniture', furniture], ['Fixtures & decor', fittings], ['Flooring packs', flooring]] as const
  function download() {
    const link = document.createElement('a')
    link.download = t('Apartment shopping list') + '.csv'
    link.href = URL.createObjectURL(new Blob([shoppingCSV(design)], { type: 'text/csv;charset=utf-8' }))
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 5000)
  }

  const priceChecked = lang === 'pl'
    ? new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(2026, 11, 13))
    : priceDate
  return <Dialog title={t('Shopping list')} className="shopping" close={close}>
    <p className="dialog-note">{t('Edit any unit price in PLN. Enter 0 for items you own. Blank prices are excluded. Catalog prices checked {date}.', { date: priceChecked })}</p>
    <div className="list-tools">
      <label><input type="checkbox" checked={unpriced} onChange={event => setUnpriced(event.target.checked)}/>{t('Missing prices only')}</label>
      <button className="text-button" onClick={download}><Download size={15}/>{t('Export CSV')}</button>
    </div>
    <div className="cost-header"><span>{t('Item')}</span><span>{t('Qty')}</span><span>{t('Unit price (PLN)')}</span><span>{t('Cost')}</span></div>
    {unpriced && !missing && <p className="dialog-note">{t('All items have prices.')}</p>}
    {sections.map(([title, lines]) => {
      const shown = unpriced ? lines.filter(line => line.price === undefined) : lines
      if (!shown.length) return null
      return <section key={title}>
        <h3>{t(title)}</h3>
        {shown.map(line => <CostRow line={line} key={line.ids?.[0] ?? line.fixture ?? line.floor}
          update={price => commit(setPrice(design, line, price))}/>)}
      </section>
    })}
    <div className="bill-total">
      <div>
        <strong>{missing ? t('Priced subtotal') : t('Total')}</strong>
        <p>{missing ? phrase(missing, missing === 1 ? '{n} line needs a price' : '{n} lines need a price', ['{n} pozycja wymaga ceny', '{n} pozycje wymagają ceny', '{n} pozycji wymaga ceny']) : t('All items included')}</p>
      </div>
      <strong>{pln.format(total)}</strong>
    </div>
  </Dialog>
}
