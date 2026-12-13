import { DoubleSide, Group, PlaneGeometry, type Material } from 'three'
import { height, radiators, type Rect, type Scope } from '../../data/apartment.ts'
import type { Design } from '../../data/design.ts'
import type { Finish } from '../../data/finishes.ts'
import { Builder } from '../geometry.ts'
import type { Materials } from '../materials.ts'
import { bathroom, hallway, kitchen, upperKitchen } from './fixtures.ts'

export type WallMode = 'cutaway' | 'full' | 'low'
const bone = '#f9f5ec'
const trim = '#fffefa'
const charcoal = '#4d4b44'

function wall(b: Builder, [l, t, r, d]: Rect, h: number, color: string, back = color) {
  const x = (l + r) / 2, z = (t + d) / 2
  b.box(x, h / 2, z, r - l, h, d - t, color)
  // Shared walls can have two paint colors. The second face looks west or north.
  if (back !== color) {
    if (r - l < d - t) b.box(l, h / 2, z, .002, h, d - t, back)
    else b.box(x, h / 2, t, r - l, h, .002, back)
  }
  b.box(x, h + .006, z, r - l, .012, d - t, bone)
  b.box(x, .056, z, r - l + .029, .112, d - t + .029, trim, .003)
}

function door(b: Builder, x: number, z: number, width: number, h: number, color: string, wood: Material) {
  if (h < 2.2) return
  b.box(x, 2.18 + (h - 2.18) / 2, z, width, h - 2.18, .24, color)
  b.box(x, h + .006, z, width, .012, .24, bone)
  b.box(x, 1.058, z, width - .051, 2.116, .066, wood)
  for (const sign of [-1, 1]) b.box(x + sign * (width / 2 - .025), 1.074, z, .07, 2.148, .263, '#8e7257')
  b.box(x, 2.148, z, width, .064, .264, '#8e7257')
  b.box(x - .378, 1.026, z + .064, .041, .154, .045, charcoal, .007)
  b.box(x - .307, 1.069, z + .098, .163, .023, .033, charcoal, .008)
  b.cylinder(x, 1.52, z + .039, .015, .015, .025, '#352f2d', 12).rotation.x = Math.PI / 2
}

function picture(b: Builder, x: number, y: number, z: number, w: number, h: number, finish: Finish, style: number) {
  const frame = b.materials.wood(finish.wood)
  b.box(x, y, z, w, h, .042, frame, .004)
  b.box(x, y, z + .022, w - .045, h - .045, .007, '#fffaf0')
  const color = [finish.accent, '#b76443', '#c4a06b'][style]
  b.box(x, y, z + .03, w * .77, h * .82, .008, style === 1 ? '#ecd4b4' : '#ede5d7')
  const cx = x + w * (style === 0 ? -.081 : .043)
  b.cylinder(cx, y + h * .092, z + .039, w * .266, w * .266, .009, color, 44).rotation.x = Math.PI / 2
  b.box(cx, y - .11 * h, z + .04, w * .532, .411 * h, .009, color)
  b.cylinder(x + .142 * w, y + (style === 2 ? .216 : -.085) * h, z + .052,
    w * .156, w * .156, .011, style === 0 ? '#dfab6d' : '#f5e7d0', 40).rotation.x = Math.PI / 2
  if (style !== 1) {
    for (let j = 0; j < 5; j++) b.box(x, y - (.188 + .035 * j) * h, z + .062, w * .686, .009, .004, '#4d6150')
  }
}

function curtain(b: Builder, x: number, z: number, width: number) {
  const geo = new PlaneGeometry(width, 2.413, 36, 8)
  const p = geo.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i) / width, y = p.getY(i)
    p.setXYZ(i, .05 * Math.sin(t * Math.PI * 10) + .008 * Math.cos(t * 4 + y),
      y + .009 * Math.sin(t * Math.PI * 8), t * width * (1 - y * .108))
  }
  geo.computeVertexNormals()
  const fabric = b.materials.fabric('#fdf9f1')
  fabric.side = DoubleSide
  b.mesh(geo, fabric, x, 1.258, z)
}

function windowUnit(b: Builder, x: number, start: number, end: number, count: number, h: number, sign: number, color: string) {
  const mid = (start + end) / 2
  const w = end - start
  b.box(x, .029, mid, .32, .058, w, '#d5d0c6')
  b.box(x, .063, mid, .133, .036, w, '#aaa49a')
  if (h < height) return
  b.box(x, 2.19 + (h - 2.19) / 2, mid, .38, h - 2.19, w, color)
  b.box(x, h + .006, mid, .38, .012, w, bone)
  b.box(x, 2.15, mid, .123, .093, w, trim)
  for (let i = 0; i <= count; i++) {
    b.box(x, 1.108, start + w / count * i, .107, 2.151, .076, trim)
  }
  for (let i = 0; i < count; i++) {
    b.box(x, 1.098, start + w / count * (i + .5), .015, 2.061, w / count - .065, b.materials.glass)
  }
  b.box(x + sign * .081, 1.108, count === 1 ? start + .079 : mid, .059, .164, .022, charcoal, .004)
  if (count === 2) {
    b.box(x + sign * .28, 2.488, mid, .026, .026, w + .475, charcoal, .009)
    for (const s of [-1, 1]) curtain(b, x + sign * .284, mid + s * (w * .5 - .039), .285)
  }
}

function radiator(b: Builder, [l, t, r, d]: Rect) {
  const x = (l + r) * .5
  b.box(x, .772, (t + d) * .5, r - l - .035, 1.14, d - t, trim, .012)
  for (let i = t + .022; i < d - .01; i += .036) b.box(x, .774, i, r - l - .019, 1.096, .019, '#eeeae3', .005)
}

export function architecture(materials: Materials, finishes: Design['finishes']) {
  const group = new Group()
  const { hall, living, bedroom, bath, balcony } = finishes
  const fixed = new Builder(materials)
  kitchen(fixed, living)
  bathroom(fixed, bath)
  fixed.box(5.735, .501, 5.35, 1.41, 1.002, .6, bone)
  fixed.box(5.735, 1.012, 5.35, 1.41, .02, .6, '#ded5c7')
  for (const z of [.166, 5.773]) {
    fixed.box(-1.08, .55, z, 1.404, 1.1, .028, materials.glass)
    fixed.box(-1.08, 1.102, z, 1.43, .04, .047, '#827b70')
  }
  for (let i = 0; i < 6; i++) {
    fixed.box(-1.76, .542, .65 + i * .932, .022, 1.075, .923, materials.glass)
    fixed.box(-1.76, .054, .65 + i * .932, .055, .108, .93, '#afa89d')
  }
  for (let i = 0; i < 7; i++) fixed.box(-1.76, .553, .175 + i * .932, .034, 1.106, .028, '#908a7e')
  fixed.box(-1.76, 1.097, 2.974, .052, .044, 5.625, '#756f64')
  group.add(fixed.build())

  type Rule = (x: number, z: number, room: Scope) => boolean
  const layers: { full: Group, cut: Group, visible: Rule }[] = []
  function layer(visible: Rule, draw: (b: Builder, h: number) => void, cutHeight = .187) {
    const builder = new Builder(materials)
    draw(builder, height)
    const full = builder.build()
    draw(builder, cutHeight)
    const cut = builder.build()
    layers.push({ full, cut, visible })
    group.add(full, cut)
  }

  layer((_, z) => z > -.25, (b, h) => {
    wall(b, [-.38, -.24, 3.6, 0], h, living.wall)
    wall(b, [4.65, -.24, 5.6, 0], h, hall.wall)
    door(b, 4.125, -.12, 1.05, h, hall.wall, materials.wood(hall.wood))
    if (h === height) for (let i = 0; i < 3; i++) picture(b, 1.365 + i * .682, 1.627, .019, .585, .825, living, i)
  })
  layer((x) => x < .33, (b, h) => wall(b, [5.34, 0, 5.6, 1.35], h, hall.wall))
  layer((_, z) => z > -.25, (b, h) => {
    wall(b, [5.6, 1.09, 8.6, 1.35], h, hall.wall)
    wall(b, [8.6, 1.09, 12.06, 1.35], h, bedroom.wall)
    if (h === height) {
      hallway(b, hall)
      for (let i = 0; i < 4; i++) {
        const x = 7.228 + .233 * i
        b.box(x, 1.653, 1.389, .04, .19, .035, materials.wood(hall.wood), .009)
        b.cylinder(x, 1.68, 1.443, .026, .026, .098, charcoal).rotation.x = Math.PI / 2
      }
      picture(b, 9.16, 1.506, 1.379, .697, .892, bedroom, 2)
    }
  })
  layer((x, _, room) => x > -.34 && room !== 'balcony', (b, h) => {
    wall(b, [-.38, 0, 0, .66], h, living.wall, balcony.wall)
    wall(b, [-.38, 2.64, 0, 3.78], h, living.wall, balcony.wall)
    wall(b, [-.38, 4.74, 0, 5.65], h, living.wall, balcony.wall)
    windowUnit(b, -.19, .66, 2.64, 2, h, 1, living.wall)
    windowUnit(b, -.19, 3.78, 4.74, 1, h, 1, living.wall)
    if (h === height) { radiator(b, radiators[0]); radiator(b, radiators[1]) }
  })
  layer(x => x < .32, (b, h) => {
    wall(b, [11.7, 1.35, 12.06, 2.01], h, bedroom.wall)
    wall(b, [11.7, 3.99, 12.06, 5.65], h, bedroom.wall)
    windowUnit(b, 11.88, 2.01, 3.99, 2, h, -1, bedroom.wall)
    if (h === height) radiator(b, radiators[2])
  })
  layer((_, z) => z < .26, (b, h) => {
    wall(b, [-.38, 5.65, 6.44, 5.94], h, living.wall)
    wall(b, [6.44, 5.65, 8.6, 5.94], h, bath.wall)
    wall(b, [8.6, 5.65, 12.06, 5.94], h, bedroom.wall)
    if (h === height) {
      b.box(5.735, 1.827, 5.35, 1.41, 1.646, .6, living.wall)
      upperKitchen(b, living, false)
    }
  })
  layer((x, _, room) => x < -.38 || room === 'living' && x < .06, (b, h) => {
    wall(b, [5.99, 2.66, 6.09, 5.05], h, bath.wall, living.wall)
    if (h === height) upperKitchen(b, living, true)
  }, 1.054)
  layer((_, z, room) => room === 'bath' && z > 0, (b, h) => {
    wall(b, [5.99, 2.56, 6.83, 2.66], h, bath.wall, hall.wall)
    wall(b, [7.75, 2.56, 8.5, 2.66], h, bath.wall, hall.wall)
    if (h === height) {
      b.box(7.29, 2.397, 2.61, .92, .506, .1, bath.wall)
      b.box(7.29, h + .006, 2.61, .92, .012, .1, bone)
      for (const x of [6.85, 7.73]) b.box(x, 1.073, 2.61, .047, 2.146, .146, bone)
    }
  }, .827)
  layer((x, _, room) => (room === 'bedroom' && x > -.1) || (room === 'bath' && x < 0), (b, h) => {
    wall(b, [8.5, 1.35, 8.6, 1.49], h, bedroom.wall, hall.wall)
    wall(b, [8.5, 2.41, 8.6, 2.66], h, bedroom.wall, hall.wall)
    wall(b, [8.5, 2.66, 8.6, 5.65], h, bedroom.wall, bath.wall)
    if (h === height) {
      b.box(8.55, 2.397, 1.95, .1, .506, .92, bedroom.wall)
      b.box(8.55, h + .006, 1.95, .1, .012, .92, bone)
      for (const z of [1.515, 2.385]) b.box(8.55, 1.073, z, .146, 2.146, .047, bone)
      b.cylinder(8.476, 1.581, 4.354, .413, .413, .036, charcoal, 40).rotation.z = Math.PI / 2
      b.cylinder(8.447, 1.581, 4.354, .393, .393, .027, '#c6d2d3', 40).rotation.z = Math.PI / 2
    }
  }, 1.212)

  function setWalls(mode: WallMode, yaw: number, room: Scope) {
    let changed = false
    for (const layer of layers) {
      const show = mode === 'full' || mode === 'cutaway' && layer.visible(Math.sin(yaw), Math.cos(yaw), room)
      if (layer.full.visible !== show) changed = true
      layer.full.visible = show
      layer.cut.visible = !layer.full.visible
    }
    return changed
  }
  return { group, setWalls }
}
