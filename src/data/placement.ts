import { doorClearances, fittings, partitions, roomAt, roomBounds, rooms, type Rect, type RoomId, type Scope } from './apartment.ts'
import { products, type Item, type Model } from './catalog.ts'

type Footprint = {
  x: number
  z: number
  w: number
  d: number
  cos: number
  sin: number
  round: boolean
}

export function footprint({ model, x, z, angle }: Omit<Item, 'id'>): Footprint {
  const rad = angle * Math.PI / 180
  const { width, depth } = products[model]
  return {
    x, z, w: width / 200, d: depth / 200, cos: Math.cos(rad), sin: Math.sin(rad),
    round: ['docksta', 'gladom', 'arstid', 'fejka', 'monstera'].includes(model),
  }
}

function rectangle([left, top, right, bottom]: Rect): Footprint {
  return {
    x: (left + right) / 2, z: (top + bottom) / 2, w: (right - left) / 2,
    d: (bottom - top) / 2, cos: 1, sin: 0, round: false,
  }
}

const obstacles = [...partitions, ...fittings].map(rectangle)
const doors = doorClearances.map(rectangle)
const balcony = rectangle(rooms.balcony.sections[0])
const interior = rectangle([0, 0, 11.7, 5.65])
const epsilon = .00001

// Project both objects onto the axes of each rotated rectangle.
function separated(a: Footprint, b: Footprint) {
  const dx = a.x - b.x, dz = a.z - b.z
  const x = Math.abs(dx * a.cos - dz * a.sin)
  const z = Math.abs(dx * a.sin + dz * a.cos)
  if (b.round) return Math.hypot(Math.max(0, x - a.w), Math.max(0, z - a.d)) >= b.w - epsilon
  const cos = Math.abs(a.cos * b.cos + a.sin * b.sin)
  const sin = Math.abs(a.sin * b.cos - a.cos * b.sin)
  return x >= a.w + b.w * cos + b.d * sin - epsilon || z >= a.d + b.w * sin + b.d * cos - epsilon
}

function overlaps(a: Footprint, b: Footprint) {
  if (a.round && b.round) return Math.hypot(a.x - b.x, a.z - b.z) < a.w + b.w - epsilon
  return (a.round || !separated(a, b)) && (b.round || !separated(b, a))
}

// Cast a ray from the selected center through the midpoint of a side. For the
// room envelope the origin is inside, so use the exit point instead of entry.
function rayDistance(origin: Footprint, dx: number, dz: number, target: Footprint) {
  const x = target.x - origin.x, z = target.z - origin.z
  if (target.round) {
    const along = x * dx + z * dz
    const chord = target.w ** 2 - (x * dz - z * dx) ** 2
    return along > 0 && chord >= 0 ? along - Math.sqrt(chord) : Infinity
  }
  const { cos, sin, w, d } = target
  let enter = -Infinity, exit = Infinity
  for (const [center, velocity, half] of [
    [x * cos - z * sin, dx * cos - dz * sin, w],
    [x * sin + z * cos, dx * sin + dz * cos, d],
  ]) {
    if (Math.abs(velocity) < epsilon) {
      if (Math.abs(center) > half) return Infinity
      continue
    }
    const mid = center / velocity, span = half / Math.abs(velocity)
    enter = Math.max(enter, mid - span)
    exit = Math.min(exit, mid + span)
  }
  if (exit < 0 || enter > exit) return Infinity
  return enter >= 0 ? enter : exit
}

export type Clearance = { x: number, z: number, dx: number, dz: number, gap: number }

export function clearanceGuides(item: Item, items: Item[]): Clearance[] {
  const box = footprint(item)
  const { cos, sin, w, d } = box
  const neighbors = items.filter(other => other.id !== item.id &&
    (other.model === 'lohals') === (item.model === 'lohals'))
  const targets = [item.x < 0 ? balcony : interior, ...obstacles, ...neighbors.map(footprint)]
  return [[cos, -sin, w], [-cos, sin, w], [sin, cos, d], [-sin, -cos, d]].map(([dx, dz, half]) => {
    const distance = Math.min(...targets.map(target => rayDistance(box, dx, dz, target)))
    return { x: box.x + dx * half, z: box.z + dz * half, dx, dz, gap: Math.max(0, distance - half) }
  })
}

export function placementIssue(item: Item, items: Item[]) {
  const box = footprint(item)
  const space = item.x < 0 ? balcony : interior
  const w = box.round ? box.w : Math.abs(box.cos) * box.w + Math.abs(box.sin) * box.d
  const d = box.round ? box.d : Math.abs(box.sin) * box.w + Math.abs(box.cos) * box.d
  if (Math.abs(box.x - space.x) + w > space.w + epsilon ||
      Math.abs(box.z - space.z) + d > space.d + epsilon ||
      obstacles.some(other => overlaps(box, other))) return 'Outside the usable floor'
  const rug = item.model === 'lohals'
  if (!rug && doors.some(other => overlaps(box, other))) return 'Keep the doorway clear'
  const hit = items.find(other => other.id !== item.id &&
    (other.model === 'lohals') === rug && overlaps(box, footprint(other)))
  if (hit) return 'Overlaps ' + products[hit.model].name
  return null
}

const preferred: Partial<Record<Model, RoomId>> = {
  tarnkullen: 'bedroom', tarva: 'bedroom', slattum: 'bedroom', tonstad: 'bedroom',
  kleppstad: 'bedroom', tarno: 'balcony', tarnoChair: 'balcony', enhet: 'bath',
}

export function findSpace(items: Item[], model: Model, scope: Scope, source?: Item) {
  const primary = source ? roomAt(source.x, source.z) : preferred[model]
  const order: RoomId[] = scope === 'all'
    ? [...new Set<RoomId>([primary ?? 'living', 'living', 'bedroom', 'hall', 'bath', 'balcony'])]
    : [scope]
  for (const id of order) {
    const [l, t, r, b] = roomBounds(id)
    const targetX = source?.x ?? (l + r) / 2
    const targetZ = source?.z ?? (t + b) / 2
    const item: Item = { ...source, id: '', model, x: 0, z: 0, angle: source?.angle ?? 0 }
    let closest = Infinity
    let best: Item | undefined
    for (let x = Math.ceil(l * 20); x <= r * 20; x++) {
      for (let z = Math.ceil(t * 20); z <= b * 20; z++) {
        item.x = x / 20
        item.z = z / 20
        const score = (item.x - targetX) ** 2 + (item.z - targetZ) ** 2
        if (score >= closest || roomAt(item.x, item.z) !== id) continue
        for (const offset of [0, 90]) {
          item.angle = ((source?.angle ?? 0) + offset) % 360
          if (!placementIssue(item, items)) {
            closest = score
            best = { ...item }
            break
          }
        }
      }
    }
    if (best) return best
  }
}
