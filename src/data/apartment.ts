// Metres, measured from the inside of the living room's upper left corner.
// X runs towards the bedroom. Z runs down the drawing.
export type Rect = readonly [left: number, top: number, right: number, bottom: number]
export type RoomId = 'balcony' | 'living' | 'hall' | 'bath' | 'bedroom'
export type Scope = RoomId | 'all'
export const roomIds: RoomId[] = ['balcony', 'living', 'hall', 'bath', 'bedroom']

export const height = 2.65
export const bounds: Rect = [-1.78, -.24, 12.06, 5.94]

type Room = {
  name: string
  sections: Rect[]
  label: [number, number]
  dimensions: string
}

export const rooms: Record<RoomId, Room> = {
  balcony: {
    name: 'Balcony',
    sections: [[-1.78, .18, -.38, 5.76]],
    label: [-1.08, 3.04],
    dimensions: '1.40 × 5.58 m',
  },
  living: {
    name: 'Living room & kitchen',
    sections: [[0, 0, 3.6, 1.35], [0, 1.35, 5.34, 2.56], [0, 2.56, 5.99, 5.05], [0, 5.05, 5.03, 5.65]],
    label: [2.26, 2.72],
    dimensions: '5.99 × 5.65 m max.',
  },
  hall: {
    name: 'Hallway',
    sections: [[3.6, 0, 5.34, 1.35], [5.34, 1.35, 8.5, 2.56]],
    label: [6.79, 1.95],
    dimensions: '1.21 m passage',
  },
  bath: {
    name: 'Bathroom',
    sections: [[6.09, 2.66, 8.5, 5.05], [6.44, 5.05, 8.5, 5.65]],
    label: [7.28, 4.07],
    dimensions: '2.41 × 2.99 m',
  },
  bedroom: {
    name: 'Bedroom',
    sections: [[8.6, 1.35, 11.7, 5.65]],
    label: [10.15, 3.51],
    dimensions: '3.10 × 4.30 m',
  },
}

export function roomAt(x: number, z: number) {
  return roomIds.find(id => rooms[id].sections.some(([l, t, r, b]) =>
    x >= l && x <= r && z >= t && z <= b))
}

export function roomBounds(id: Scope): Rect {
  if (id === 'all') return bounds
  const parts = rooms[id].sections
  return [
    Math.min(...parts.map(p => p[0])), Math.min(...parts.map(p => p[1])),
    Math.max(...parts.map(p => p[2])), Math.max(...parts.map(p => p[3])),
  ]
}

export function roomArea(id: RoomId) {
  return rooms[id].sections.reduce((area, [l, t, r, b]) => area + (r - l) * (b - t), 0)
}

export const interiorArea = roomIds.reduce((total, id) => id === 'balcony' ? total : total + roomArea(id), 0)

// Openings are reserved too. Objects can pass through them while dragging but
// cannot be left straddling a partition, radiator or service shaft.
export const partitions: Rect[] = [
  [5.34, 0, 11.7, 1.35],
  [5.99, 2.56, 8.6, 2.66],
  [5.99, 2.66, 6.09, 5.05],
  [8.5, 1.35, 8.6, 5.65],
  [5.03, 5.05, 6.44, 5.65],
]

export const radiators: Rect[] = [
  [0, 2.93, .12, 3.5], [0, 4.96, .12, 5.46], [11.58, 4.41, 11.7, 5.01],
]

export const fixtures = {
  hob: { name: 'Cooktop, oven & cabinets', room: 'living', rect: [3.2, 5.03, 5.03, 5.65] },
  sink: { name: 'Sink & cabinets', room: 'living', rect: [5.37, 3.28, 5.99, 5.05] },
  fridge: { name: 'Fridge', room: 'living', rect: [5.37, 2.66, 5.99, 3.28] },
  tub: { name: 'Bath & shower', room: 'bath', rect: [6.46, 4.92, 8.49, 5.65] },
  toilet: { name: 'Toilet', room: 'bath', rect: [6.09, 4.13, 6.8, 4.55] },
  vanity: { name: 'Vanity & mirror', room: 'bath', rect: [7.97, 3.84, 8.5, 4.84] },
  console: { name: 'Entry shelf & mirror', room: 'hall', rect: [5.43, 1.35, 6.51, 1.575] },
  hallDecor: { name: 'Entry mat & hooks', room: 'hall' },
  bathMat: { name: 'Bath mat', room: 'bath' },
  gallery: { name: 'Living room prints', room: 'living' },
  artwork: { name: 'Bedroom print', room: 'bedroom' },
  curtains: { name: 'Living room curtains', room: 'living' },
  drapes: { name: 'Bedroom curtains', room: 'bedroom' },
} satisfies Record<string, { name: string, room: RoomId, rect?: Rect }>

export type FixtureId = keyof typeof fixtures
export const fixtureIds = Object.keys(fixtures) as FixtureId[]

export function fixtureRect(id: FixtureId): Rect | undefined {
  const part = fixtures[id]
  if ('rect' in part) return part.rect
}

export const doorClearances: Rect[] = [
  [3.6, 0, 4.65, .95], [6.83, 1.72, 7.75, 2.56], [8.6, 1.49, 9.44, 2.41],
  [0, .66, .84, 2.64], [0, 3.78, .83, 4.74], [10.87, 2.01, 11.7, 3.99],
]
