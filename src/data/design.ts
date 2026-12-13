import { fixtureIds, fixtures, roomAt, roomIds, type FixtureId, type RoomId, type Scope } from './apartment.ts'
import { initialItems, products, shapes, type CustomProduct, type Item } from './catalog.ts'
import type { Pack } from './budget.ts'
import { floors, looks, paintSurfaces, roomFinish, type Finish, type Floor, type Look } from './finishes.ts'
import { placementIssue } from './placement.ts'

export type Design = {
  items: Item[]
  fixtures: FixtureId[]
  fixturePrices: Partial<Record<FixtureId, number>>
  packs: Partial<Record<Floor, Pack>>
  finishes: Record<RoomId, Finish>
}

export const storageKey = 'vibe-architect.apartment.v1'

export function restyle(look: Look): Design['finishes'] {
  return Object.fromEntries(roomIds.map(id => [id, roomFinish(look, id)])) as Design['finishes']
}

export const initialDesign: Design = {
  items: initialItems, finishes: restyle(looks[0]), fixtures: fixtureIds, fixturePrices: {}, packs: {},
}
export const emptyDesign: Design = { ...initialDesign, items: [], fixtures: [] }

export function applyFinish(design: Design, scope: Scope, change: Partial<Finish> | Look): Design {
  const finishes = { ...design.finishes }
  let changed = false
  for (const id of roomIds) {
    if (scope !== 'all' && scope !== id) continue
    const patch = 'id' in change ? roomFinish(change, id) : { ...change }
    if ('wall' in patch) patch.walls = undefined
    if (Object.entries(patch).every(([key, value]) => finishes[id][key as keyof Finish] === value)) continue
    finishes[id] = { ...finishes[id], ...patch }
    changed = true
  }
  return changed ? { ...design, finishes } : design
}

export function itemsIn(items: Item[], room: Scope) {
  return room === 'all' ? items : items.filter(item => roomAt(item.x, item.z) === room)
}

function isColor(value: unknown) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}

function validPrice(value: unknown) {
  return value === undefined || (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1e8)
}

function validCustom(p?: CustomProduct) {
  return p && typeof p.name === 'string' && p.name.trim().length && p.name.length <= 60 &&
    typeof p.brand === 'string' && p.brand.length <= 40 && shapes.includes(p.type) &&
    typeof p.url === 'string' && (!p.url || (/^https?:\/\//i.test(p.url) && URL.canParse(p.url))) &&
    [p.width, p.depth, p.height].every(n => Number.isFinite(n) && n >= .1 && n <= 1200) && p.height <= 265
}

function record(value: unknown) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function parseDesign(text: string): Design {
  const data = JSON.parse(text) as Design
  if (!record(data)) throw Error('Invalid design')
  // Designs from before removable fixtures always included every built-in.
  if (data.fixtures === undefined) data.fixtures = fixtureIds
  if (data.fixturePrices === undefined) data.fixturePrices = {}
  if (data.packs === undefined) data.packs = {}
  if (!Array.isArray(data.fixtures) || data.fixtures.some(id => !fixtureIds.includes(id)) ||
      new Set(data.fixtures).size !== data.fixtures.length || !record(data.fixturePrices) ||
      Object.entries(data.fixturePrices).some(([id, value]) => !Object.hasOwn(fixtures, id) || !validPrice(value))) {
    throw Error('Invalid fixtures')
  }
  if (!record(data.packs) || Object.entries(data.packs).some(([id, p]) =>
    !Object.hasOwn(floors, id) || !record(p) || !Number.isFinite(p.coverage) || p.coverage < .01 || p.coverage > 100 ||
    !Number.isInteger(p.pieces) || p.pieces < 1 || p.pieces > 1000 ||
    !Number.isFinite(p.waste) || p.waste < 0 || p.waste > 100 || !validPrice(p.price))) {
    throw Error('Invalid flooring calculation')
  }
  const ids = new Set<string>()
  if (!Array.isArray(data?.items) || data.items.length > 250 ||
      !roomIds.every(id => {
        const f = data.finishes?.[id]
        return f && typeof f.floor === 'string' && Object.hasOwn(floors, f.floor) && [0, 90].includes(f.direction) &&
          [f.wall, f.accent, f.fabric, f.wood].every(isColor) &&
          (f.walls === undefined || (record(f.walls) && Object.entries(f.walls).every(([side, paint]) =>
            paintSurfaces[id].some(face => face.side === side) && isColor(paint))))
      })) throw Error('Invalid room finishes')
  for (const item of data.items) {
    if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id) ||
        typeof item.model !== 'string' || !validPrice(item.price) ||
        (item.model === 'custom' ? !validCustom(item.custom) : !Object.hasOwn(products, item.model) || item.custom !== undefined) ||
        ![item.x, item.z, item.angle].every(Number.isFinite) || Math.abs(item.angle) > 360 ||
        (item.color !== undefined && !isColor(item.color))) {
      throw Error('Invalid furniture')
    }
    ids.add(item.id)
  }
  if (data.items.some(item => placementIssue(item, data.items, data.fixtures))) throw Error('Invalid furniture placement')
  return data
}

export type History = { past: Design[], design: Design, future: Design[] }
export type Action = Design | 'undo' | 'redo'

export function historyReducer(state: History, action: Action): History {
  const { past, design, future } = state
  if (action === design) return state
  if (action === 'undo') {
    const previous = past.at(-1)
    return previous ? { past: past.slice(0, -1), design: previous, future: [design, ...future] } : state
  }
  if (action === 'redo') {
    return future.length ? { past: [...past, design], design: future[0], future: future.slice(1) } : state
  }
  return { past: [...past.slice(-59), design], design: action, future: [] }
}
