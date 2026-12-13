import { roomAt, roomIds, type RoomId, type Scope } from './apartment.ts'
import { initialItems, products, type Item } from './catalog.ts'
import { floors, looks, roomFinish, type Finish, type Look } from './finishes.ts'
import { placementIssue } from './placement.ts'

export type Design = {
  items: Item[]
  finishes: Record<RoomId, Finish>
}

export const storageKey = 'vibe-architect.apartment.v1'

export function restyle(look: Look): Design['finishes'] {
  return Object.fromEntries(roomIds.map(id => [id, roomFinish(look, id)])) as Design['finishes']
}

export const initialDesign: Design = { items: initialItems, finishes: restyle(looks[0]) }

export function applyFinish(design: Design, scope: Scope, change: Partial<Finish> | Look): Design {
  const finishes = { ...design.finishes }
  let changed = false
  for (const id of roomIds) {
    if (scope !== 'all' && scope !== id) continue
    const patch = 'id' in change ? roomFinish(change, id) : change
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

export function parseDesign(text: string): Design {
  const data = JSON.parse(text) as Design
  const ids = new Set<string>()
  if (!Array.isArray(data?.items) || data.items.length > 250 ||
      !roomIds.every(id => {
        const f = data.finishes?.[id]
        return f && typeof f.floor === 'string' && Object.hasOwn(floors, f.floor) && [0, 90].includes(f.direction) &&
          [f.wall, f.accent, f.fabric, f.wood].every(isColor)
      })) throw Error('Invalid room finishes')
  for (const item of data.items) {
    if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id) ||
        typeof item.model !== 'string' || !Object.hasOwn(products, item.model) ||
        ![item.x, item.z, item.angle].every(Number.isFinite) || Math.abs(item.angle) > 360 ||
        (item.color !== undefined && !isColor(item.color))) {
      throw Error('Invalid furniture')
    }
    ids.add(item.id)
  }
  if (data.items.some(item => placementIssue(item, data.items))) throw Error('Invalid furniture placement')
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
