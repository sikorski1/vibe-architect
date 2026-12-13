import type { RoomId } from './apartment.ts'

export const floors = {
  oak: { name: 'Natural oak', map: 'wood_floor', color: '#cda77f' },
  ash: { name: 'White ash', map: 'wood_floor', color: '#dfcfb7' },
  pine: { name: 'Honey pine', map: 'wooden_floor_02', color: '#c59468' },
  walnut: { name: 'Walnut', map: 'wood_floor', color: '#956647' },
  smoked: { name: 'Smoked oak', map: 'wood_floor', color: '#69584c' },
  herringbone: { name: 'Herringbone', map: 'herringbone', color: '#c7a17b' },
  terrazzo: { name: 'Terrazzo', map: 'terrazzo', color: '#e1dacf' },
  limestone: { name: 'Limestone', map: 'stone', color: '#d3cbbb' },
  slate: { name: 'Slate', map: 'stone', color: '#838581' },
} as const

export type Floor = keyof typeof floors
export type Finish = {
  wall: string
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
