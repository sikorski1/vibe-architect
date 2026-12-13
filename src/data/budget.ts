import { phrase, t } from '../i18n.ts'
import { fixtures, roomArea, roomIds, type FixtureId, type Scope } from './apartment.ts'
import { itemProduct, products } from './catalog.ts'
import type { Design } from './design.ts'
import { floors, type Floor } from './finishes.ts'

export const pln = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' })
export const priceDate = '13 Dec 2026'

export type Pack = { coverage: number, pieces: number, waste: number, price?: number }
export const lazaroUrl = 'https://www.castorama.pl/panele-podlogowe-winylowe-weninger-spc-dab-lazaro-jodelka-1-48-m2/5902188793659_CAPL.prd'

export function packDefaults(id: Floor): Pack {
  if (id === 'lazaro') return { coverage: 1.48, pieces: 20, waste: 12, price: 160.70 }
  if (id === 'herringbone') return { coverage: 1.8, pieces: 20, waste: 12 }
  const { map } = floors[id]
  if (map === 'stone' || map === 'terrazzo') return { coverage: 1.44, pieces: 4, waste: 10 }
  return { coverage: 2.4, pieces: 8, waste: 10 }
}

export function estimateFloor(area: number, pack: Pack) {
  const needed = area * (1 + pack.waste / 100)
  const packs = Math.ceil(needed / pack.coverage - 1e-9)
  const pieces = Math.ceil(needed / pack.coverage * pack.pieces - 1e-9)
  const order = packs * pack.coverage
  return { area, needed, packs, pieces, order, spare: order - area }
}

export function floorOrders(design: Design, scope: Scope = 'all') {
  const areas = new Map<Floor, number>()
  for (const id of roomIds) {
    if (scope !== 'all' && id !== scope) continue
    const floor = design.finishes[id].floor
    areas.set(floor, (areas.get(floor) ?? 0) + roomArea(id))
  }
  return Array.from(areas, ([floor, area]) => {
    const pack = design.packs[floor] ?? packDefaults(floor)
    return { floor, pack, ...estimateFloor(area, pack) }
  })
}

export type Line = {
  name: string
  brand: string
  detail: string
  url?: string
  price?: number
  quantity: number
  ids?: string[]
  fixture?: FixtureId
  floor?: Floor
  defaultPrice?: number
  override?: boolean
}

export function lineTotal(line: Line) {
  return line.price === undefined ? undefined : Math.round(line.price * 100) * line.quantity / 100
}

export function shoppingList(design: Design) {
  const groups = new Map<string, Line>()
  for (const item of design.items) {
    const product = itemProduct(item)
    const { width, depth, height, name, brand, url, type } = product
    const key = JSON.stringify([item.model, item.custom, item.color, item.price])
    const match = groups.get(key)
    if (match) {
      match.quantity++
      match.ids!.push(item.id)
    } else {
      const defaultPrice = item.model === 'custom' ? undefined : products[item.model].price
      const detail = t(type) + ' · ' + [width, depth, height].join(' × ') + ' cm' + (item.color ? ' · ' + item.color : '')
      groups.set(key, { name, brand, detail, url, ids: [item.id], quantity: 1, defaultPrice,
        price: item.price ?? defaultPrice, override: item.price !== undefined })
    }
  }
  const furniture = [...groups.values()]
  const fittings: Line[] = design.fixtures.map(fixture => ({
    name: t(fixtures[fixture].name), brand: t('Fixtures'), detail: t('Set'), fixture,
    price: design.fixturePrices[fixture], quantity: 1,
  }))
  const flooring: Line[] = floorOrders(design).map(({ floor, pack, packs, order }) => ({
    name: t(floors[floor].name), brand: floor === 'lazaro' ? 'Weninger' : t('Flooring'),
    detail: t('{area} m² · {coverage} m²/pack', { area: order.toFixed(2), coverage: pack.coverage }),
    url: floor === 'lazaro' ? lazaroUrl : undefined,
    price: pack.price, defaultPrice: packDefaults(floor).price, quantity: packs, floor,
    override: design.packs[floor]?.price !== undefined && design.packs[floor]?.price !== packDefaults(floor).price,
  }))
  const lines = [...furniture, ...fittings, ...flooring]
  const total = lines.reduce((sum, line) => sum + Math.round((lineTotal(line) ?? 0) * 100), 0) / 100
  return { lines, furniture, fittings, flooring, total, missing: lines.filter(line => line.price === undefined).length }
}

export function setPrice(design: Design, line: Line, price?: number): Design {
  if (line.floor) {
    const pack = design.packs[line.floor] ?? packDefaults(line.floor)
    return { ...design, packs: { ...design.packs, [line.floor]: { ...pack, price: price ?? line.defaultPrice } } }
  }
  if (line.fixture) return { ...design, fixturePrices: { ...design.fixturePrices, [line.fixture]: price } }
  return { ...design, items: design.items.map(item => line.ids?.includes(item.id) ? { ...item, price } : item) }
}

export function shoppingCSV(design: Design) {
  const { lines, total, missing } = shoppingList(design)
  const rows = [
    [t('Brand'), t('Item'), t('Details'), t('Qty'), t('Unit PLN'), t('Total PLN'), t('Link')],
    ...lines.map(line => [line.brand, line.name, line.detail, line.quantity, line.price, lineTotal(line), line.url]),
    ['', t(missing ? 'Subtotal' : 'Total'), phrase(missing, '{n} unpriced lines', ['{n} pozycja bez ceny', '{n} pozycje bez ceny', '{n} pozycji bez ceny']), '', '', total, ''],
  ]
  return '\uFEFF' + rows.map(row => row.map(value => {
    if (typeof value === 'number') return String(value).replace('.', ',')
    const text = (value ?? '').replace(/^([\s]*[=+@-])/, "'$1")
    return '"' + text.replaceAll('"', '""') + '"'
  }).join(';')).join('\r\n')
}
