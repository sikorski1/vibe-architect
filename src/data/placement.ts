import { doorClearances, fixtureIds, fixtureRect, partitions, radiators, type FixtureId, roomAt, roomBounds, rooms, type Rect, type RoomId, type Scope } from './apartment.ts'
import { isRug, itemProduct, type Item } from './catalog.ts'

type Footprint = {
  x: number
  z: number
  w: number
  d: number
  cos: number
  sin: number
  round: boolean
}

export function footprint({ model, custom, x, z, angle }: Omit<Item, 'id'>): Footprint {
  const rad = angle * Math.PI / 180
  const { width, depth } = itemProduct({ model, custom })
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

const walls = partitions.map(rectangle)
const permanent = [...walls, ...radiators.map(rectangle)]
const fixed = fixtureIds.flatMap(id => {
  const rect = fixtureRect(id)
  return rect ? [{ id, box: rectangle(rect) }] : []
})

function obstacles(ids: FixtureId[]) {
  return [...permanent, ...fixed.filter(f => ids.includes(f.id)).map(f => f.box)]
}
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

export function clearanceGuides(item: Item, items: Item[], ids = fixtureIds): Clearance[] {
  const box = footprint(item)
  const { cos, sin, w, d } = box
  const neighbors = items.filter(other => other.id !== item.id &&
    isRug(other) === isRug(item))
  const targets = [item.x < 0 ? balcony : interior, ...obstacles(ids), ...neighbors.map(footprint)]
  return [[cos, -sin, w], [-cos, sin, w], [sin, cos, d], [-sin, -cos, d]].map(([dx, dz, half]) => {
    const distance = Math.min(...targets.map(target => rayDistance(box, dx, dz, target)))
    return { x: box.x + dx * half, z: box.z + dz * half, dx, dz, gap: Math.max(0, distance - half) }
  })
}

export function placementIssue(item: Item, items: Item[], ids = fixtureIds) {
  return checkPlacement(item, items, obstacles(ids))
}

function checkPlacement(item: Item, items: Item[], obstacles: Footprint[]) {
  const box = footprint(item)
  const space = item.x < 0 ? balcony : interior
  const { w, d } = extents(box)
  if (Math.abs(box.x - space.x) + w > space.w + epsilon ||
      Math.abs(box.z - space.z) + d > space.d + epsilon ||
      obstacles.some(other => overlaps(box, other))) return 'Outside the usable floor'
  const rug = isRug(item)
  if (!rug && doors.some(other => overlaps(box, other))) return 'Keep the doorway clear'
  const hit = items.find(other => other.id !== item.id &&
    isRug(other) === rug && overlaps(box, footprint(other)))
  if (hit) return 'Overlaps ' + itemProduct(hit).name
  return null
}

const preferred: Partial<Record<Item['model'], RoomId>> = {
  tarnkullen: 'bedroom', tarva: 'bedroom', slattum: 'bedroom', tonstad: 'bedroom',
  kleppstad: 'bedroom', tarno: 'balcony', tarnoChair: 'balcony', enhet: 'bath',
}

export function findSpace(items: Item[], model: Item['model'], scope: Scope, source?: Item, ids = fixtureIds) {
  const blocked = obstacles(ids)
  const primary = source?.id ? roomAt(source.x, source.z) : preferred[model]
  const order: RoomId[] = scope === 'all'
    ? [...new Set<RoomId>([primary ?? 'living', 'living', 'bedroom', 'hall', 'bath', 'balcony'])]
    : [scope]
  for (const id of order) {
    const [l, t, r, b] = roomBounds(id)
    const targetX = source?.id ? source.x : (l + r) / 2
    const targetZ = source?.id ? source.z : (t + b) / 2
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
          if (!checkPlacement(item, items, blocked)) {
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

function extents(box: Footprint) {
  const c = Math.abs(box.cos), s = Math.abs(box.sin)
  return box.round ? { w: box.w, d: box.d } : { w: box.w * c + box.d * s, d: box.w * s + box.d * c }
}

// Sweep a footprint along a plan axis until it touches a structural wall.
// Projecting both rectangles onto their four axes also covers diagonal pieces.
function contact(a: Footprint, b: Footprint, dx: number, dz: number) {
  const x = b.x - a.x, z = b.z - a.z
  if (a.round) {
    const side = Math.max(0, dx ? Math.abs(z) - b.d : Math.abs(x) - b.w)
    if (side >= a.w) return Infinity
    const toSide = x * dx + z * dz - (dx ? b.w : b.d)
    return toSide >= -epsilon ? toSide - Math.sqrt(a.w ** 2 - side ** 2) : Infinity
  }
  let enter = -Infinity, exit = Infinity
  for (const [u, v] of [[1, 0], [0, 1], [a.cos, -a.sin], [a.sin, a.cos]]) {
    const projection = u * x + v * z
    const span = Math.abs(u) * b.w + Math.abs(v) * b.d +
      Math.abs(u * a.cos - v * a.sin) * a.w + Math.abs(u * a.sin + v * a.cos) * a.d
    const speed = u * dx + v * dz
    if (Math.abs(speed) < epsilon) {
      if (Math.abs(projection) >= span - epsilon) return Infinity
    } else {
      enter = Math.max(enter, projection / speed - span / Math.abs(speed))
      exit = Math.min(exit, projection / speed + span / Math.abs(speed))
    }
  }
  // Turning a piece may put a corner through a wall before a new offset
  // is applied. Retain the penetration depth only for the wall ahead.
  if (enter < 0 && x * dx + z * dz < (dx ? b.w : b.d) - epsilon) return Infinity
  return exit > Math.max(0, enter) + epsilon ? enter : Infinity
}

export const directions = {
  Left: [-1, 0], Right: [1, 0], Top: [0, -1], Bottom: [0, 1],
} as const
export type Side = keyof typeof directions

function signedGap(item: Item, side: Side) {
  const [dx, dz] = directions[side]
  const box = footprint(item)
  const { w, d } = extents(box)
  const space = item.x < 0 ? balcony : interior
  const edge = dx ? space.w - w + (space.x - item.x) * dx : space.d - d + (space.z - item.z) * dz
  return Math.min(edge, ...walls.map(wall => contact(box, wall, dx, dz)))
}

export function wallDistance(item: Item, side: Side) {
  return Math.max(0, signedGap(item, side))
}

export function positionFromWall(item: Item, side: Side, cm: number): Item {
  const [dx, dz] = directions[side]
  const shift = signedGap(item, side) - cm / 100
  return { ...item, x: item.x + shift * dx, z: item.z + shift * dz }
}

type Match = { center: number, edge: number, start: number, end: number }
export type Snap = { item: Item, x?: Match, z?: Match }

// Compare distances before grid rounding. A 5 cm grid would otherwise move
// some targets away from the magnet and attract others from too far away.
export function snapPlacement(item: Item, items: Item[], ids = fixtureIds, pointer: Pick<Item, 'x' | 'z'> = item): Snap {
  const box = footprint(item)
  const { w, d } = extents(box)
  const blocked = obstacles(ids)
  const space = item.x < 0 ? balcony : interior
  const xs: Match[] = [], zs: Match[] = []
  const near = .06

  // Keep the edge that caused each snap so the renderer can show a guide
  // between the two matching surfaces while the pointer is down.
  function align(target: Footprint, kind: 'boundary' | 'fixed' | 'item') {
    const e = extents(target)
    const gapX = Math.abs(box.x - target.x) - w - e.w
    const gapZ = Math.abs(box.z - target.z) - d - e.d
    if (gapX > .6 || gapZ > .6) return
    const neighbor = kind === 'item'
    const minX = neighbor ? Math.min(target.x - e.w, box.x - w) : box.x - w
    const maxX = neighbor ? Math.max(target.x + e.w, box.x + w) : box.x + w
    const minZ = neighbor ? Math.min(target.z - e.d, box.z - d) : box.z - d
    const maxZ = neighbor ? Math.max(target.z + e.d, box.z + d) : box.z + d
    function x(center: number, edge: number) {
      if (Math.abs(center - pointer.x) <= near + epsilon) xs.push({ center, edge, start: minZ, end: maxZ })
    }
    function z(center: number, edge: number) {
      if (Math.abs(center - pointer.z) <= near + epsilon) zs.push({ center, edge, start: minX, end: maxX })
    }
    for (const sign of [-1, 1]) {
      const left = target.x + sign * e.w, top = target.z + sign * e.d
      if (kind !== 'boundary') {
        if (gapZ <= near) x(left + sign * w, left)
        if (gapX <= near) z(top + sign * d, top)
      }
      if (kind !== 'fixed') {
        x(left - sign * w, left)
        z(top - sign * d, top)
      }
    }
    if (neighbor) {
      x(target.x, target.x)
      z(target.z, target.z)
    }
  }
  align(space, 'boundary')
  for (const target of blocked) align(target, 'fixed')
  for (const other of items) {
    if (item.id !== other.id && isRug(item) === isRug(other)) align(footprint(other), 'item')
  }
  xs.sort((a, b) => Math.abs(a.center - pointer.x) - Math.abs(b.center - pointer.x))
  zs.sort((a, b) => Math.abs(a.center - pointer.z) - Math.abs(b.center - pointer.z))
  const candidates = [
    ...xs.flatMap(x => zs.map(z => ({ x, z }))),
    ...xs.map(x => ({ x, z: undefined })), ...zs.map(z => ({ x: undefined, z })),
  ]
  for (const { x, z } of candidates) {
    const next = { ...item, x: x?.center ?? item.x, z: z?.center ?? item.z }
    if (!checkPlacement(next, items, blocked)) return { item: next, x, z }
  }
  return { item }
}
