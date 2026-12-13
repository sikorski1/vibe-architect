import type { RoomId } from './apartment.ts'

export const floors = {
  oak: { name: 'Natural oak', map: 'wood_floor', color: '#cda77f' },
  ash: { name: 'White ash', map: 'wood_floor', color: '#dfcfb7' },
  pine: { name: 'Honey pine', map: 'wooden_floor_02', color: '#c59468' },
  walnut: { name: 'Walnut', map: 'wood_floor', color: '#956647' },
  smoked: { name: 'Smoked oak', map: 'wood_floor', color: '#69584c' },
  herringbone: { name: 'Herringbone', map: 'herringbone', color: '#c7a17b' },
  lazaro: { name: 'Lazaro herringbone', map: 'lazaro', color: '#d4b48c' },
  terrazzo: { name: 'Terrazzo', map: 'terrazzo', color: '#e1dacf' },
  limestone: { name: 'Limestone', map: 'stone', color: '#d3cbbb' },
  slate: { name: 'Slate', map: 'stone', color: '#838581' },
} as const

export function materialUrl(name: string) {
  return new URL(`../resources/materials/${name}.webp`, import.meta.url).href
}

export function floorPreview(map: typeof floors[Floor]['map']) {
  return materialUrl(map === 'herringbone' || map === 'lazaro' ? map + '-preview' : map)
}

export type Floor = keyof typeof floors
export type Finish = {
  wall: string
  walls?: Partial<Record<Face, string>>
  accent: string
  wood: string
  fabric: string
  floor: Floor
  direction: number
}

export const looks = [
  { id: 'natural', name: 'Natural', wall: '#f5eee2', accent: '#7c9176', wood: '#c4986a', fabric: '#e3d6c3', floor: 'oak' },
  { id: 'japandi', name: 'Japandi', wall: '#d0c3ae', accent: '#514d42', wood: '#845e40', fabric: '#f6f1e7', floor: 'ash' },
  { id: 'coastal', name: 'Coastal', wall: '#e2eef0', accent: '#385b72', wood: '#cdb18a', fabric: '#a8c4ce', floor: 'ash' },
  { id: 'clay', name: 'Terracotta', wall: '#ecc2a8', accent: '#b76443', wood: '#a16b4b', fabric: '#f8ddbf', floor: 'herringbone' },
  { id: 'midcentury', name: 'Mid-century', wall: '#abba9d', accent: '#265750', wood: '#805032', fabric: '#bd6c39', floor: 'walnut' },
] as const

export type Look = typeof looks[number]

export function roomFinish(look: Look, id: RoomId): Finish {
  const { wall, accent, wood, fabric, floor } = look
  return { wall, accent, wood, fabric, direction: 0,
    floor: id === 'balcony' ? 'limestone' : id === 'bath' ? 'terrazzo' : floor }
}

export const paint = [
  '#fffdf8', '#f5eee2', '#ddd2c0', '#c4b9aa', '#977962', '#57473e',
  '#e2e8db', '#c6cfba', '#9caa8c', '#7c9176', '#476153', '#265750',
  '#dce7ea', '#b5c8d1', '#849fb2', '#577c95', '#384f62', '#2c333b',
  '#f2ddcf', '#ecc2a8', '#d9997b', '#b76443', '#984d36', '#71433a',
]

export type Face = 'top' | 'right' | 'bottom' | 'left' | 'entry' | 'recess'
type Surface = { side: Face, name: string, path: string, yaw: number }

// Paths follow the inside wall faces in the same coordinates as the floor plan.
export const paintSurfaces: Record<RoomId, Surface[]> = {
  balcony: [
    { side: 'right', name: 'Apartment facade', path: 'M-.38 .18V.66M-.38 2.64V3.78M-.38 4.74V5.65', yaw: -1.32 },
  ],
  living: [
    { side: 'top', name: 'Sofa wall', path: 'M0 0H3.6', yaw: .08 },
    { side: 'right', name: 'Kitchen partition', path: 'M5.99 2.66V5.05', yaw: -1.22 },
    { side: 'bottom', name: 'TV & cooktop wall', path: 'M0 5.65H5.03', yaw: 3.04 },
    { side: 'left', name: 'Balcony windows', path: 'M0 0V.66M0 2.64V3.78M0 4.74V5.65', yaw: 1.48 },
    { side: 'recess', name: 'Service shaft', path: 'M5.03 5.65V5.05H5.99', yaw: -2.42 },
  ],
  hall: [
    { side: 'entry', name: 'Front door', path: 'M4.65 0H5.34', yaw: .12 },
    { side: 'recess', name: 'Entry return', path: 'M5.34 0V1.35', yaw: -1.27 },
    { side: 'top', name: 'Mirror wall', path: 'M5.34 1.35H8.5', yaw: .12 },
    { side: 'bottom', name: 'Bathroom doorway', path: 'M5.99 2.56H6.83M7.75 2.56H8.5', yaw: 3.05 },
    { side: 'right', name: 'Bedroom doorway', path: 'M8.5 1.35V1.49M8.5 2.41V2.56', yaw: -1.34 },
  ],
  bath: [
    { side: 'top', name: 'Door wall', path: 'M6.09 2.66H6.83M7.75 2.66H8.5', yaw: .08 },
    { side: 'right', name: 'Vanity wall', path: 'M8.5 2.66V5.65', yaw: -1.42 },
    { side: 'bottom', name: 'Bath wall', path: 'M6.44 5.65H8.5', yaw: 3.02 },
    { side: 'left', name: 'Toilet wall', path: 'M6.09 2.66V5.05', yaw: 1.42 },
    { side: 'recess', name: 'Service shaft', path: 'M6.09 5.05H6.44V5.65', yaw: 2.25 },
  ],
  bedroom: [
    { side: 'top', name: 'Wardrobe wall', path: 'M8.6 1.35H11.7', yaw: .08 },
    { side: 'right', name: 'Window wall', path: 'M11.7 1.35V2.01M11.7 3.99V5.65', yaw: -1.4 },
    { side: 'bottom', name: 'Opposite wardrobe', path: 'M8.6 5.65H11.7', yaw: 3.03 },
    { side: 'left', name: 'Headboard wall', path: 'M8.6 1.35V1.49M8.6 2.41V5.65', yaw: 1.44 },
  ],
}

export function wallColor(finish: Finish, side: Face) {
  return finish.walls?.[side] ?? finish.wall
}
