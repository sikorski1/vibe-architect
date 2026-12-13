import { itemProduct, type CustomProduct, type Item } from '../../data/catalog.ts'
import type { Finish } from '../../data/finishes.ts'
import { Builder } from '../geometry.ts'
import type { Materials } from '../materials.ts'
import { bed } from './bed.ts'
import { books, ceramics, monstera, palm, plant, vase } from './details.ts'
import { diningChair, komma, poang, sofa, tarno, wingChair } from './seating.ts'
import { table } from './tables.ts'

function shelves(b: Builder, item: Item, color: string) {
  const product = itemProduct(item)
  const w = product.width / 100, h = product.height / 100, d = product.depth / 100
  const kallax = item.model === 'kallax'
  const material = b.materials.wood(color)
  const t = kallax ? .037 : .021
  for (const s of [-1, 1]) b.box(s * (w - t) / 2, h / 2, 0, t, h, d, material, .003)
  const n = kallax ? 2 : 6
  const base = kallax ? 0 : .065
  if (kallax) b.box(0, h / 2, 0, .016, h - 2 * t, d - .001, material)
  else b.box(0, h / 2, -d / 2 + .007, w, h, .014, material)
  for (let i = 0; i <= n; i++) {
    const y = base + (h - base - t) * (i / n)
    b.box(0, y + t / 2, 0, w - 2 * t, t, d, material)
    if (kallax && i === n) {
      plant(b, .19, h, 0, .31)
      books(b, -.13, h, .019, 2, true)
    } else if (i !== n) {
      if (i % 3 === 1) ceramics(b, -.27, y + t, .018)
      else books(b, -.316, y + t, .027, 6)
      if (i % 2) vase(b, .213, y + t, 0, .216)
      else books(b, .177, y + t, .009, 4, true)
    }
  }
}

function bestaDoors(b: Builder, color: string) {
  const carcass = '#2c2b2a'
  const door = b.materials.wood(color)
  const groove = '#4e382c'
  b.box(0, .19, -.012, 1.8, .38, .396, carcass)
  const w = .591, h = .363
  for (const x of [-.594, 0, .594]) {
    b.box(x, .188, .194, w, h, .016, groove)
    const n = 23
    const slat = (w - .005) / n
    for (let i = 0; i < n; i++) {
      const gx = x - (w - .005) / 2 + slat * (i + .5)
      b.box(gx, .188, .206, slat - .003, h - .004, .008, door, .0015)
    }
  }
}

function storage(b: Builder, item: Item, color: string) {
  const wood = b.materials.wood(color)
  if (item.model === 'besta') {
    b.box(0, .186, -.016, 1.79, .368, .388, '#755a41')
    b.box(0, .377, 0, 1.8, .026, .42, wood, .005)
    for (const x of [-.599, .599]) b.box(x, .19, .194, .594, .345, .031, wood, .003)
    b.box(0, .112, .194, .591, .184, .031, wood, .003)
    b.box(0, .283, .183, .589, .144, .01, '#40342c')
    b.box(0, .417, 0, .579, .035, .22, '#373732', .012)
    b.box(0, .485, 0, .131, .154, .062, '#3f403d')
    b.box(0, .851, -.025, 1.221, .688, .037, '#222625', .012)
    b.box(0, .856, -.004, 1.195, .65, .006, '#344448')
    plant(b, -.748, .39, .012, .343)
    vase(b, .762, .39, -.015, .24)
  } else if (item.model === 'kleppstad') {
    b.box(0, .881, -.029, 1.167, 1.757, .492, color, .006)
    for (const x of [-.389, 0, .389]) {
      b.box(x, .908, .23, .384, 1.68, .029, color, .005)
      b.oval(x + (x < 0 ? .145 : -.145), .873, .256, .018, .018, .019, '#9d8e7c')
    }
    b.box(0, 1.741, -.015, 1.17, .037, .52, color)
  } else if (item.model === 'enhet') {
    for (const x of [-.141, .141]) for (const z of [-.141, .141]) b.box(x, .9, z, .018, 1.8, .018, color)
    for (let i = 0; i < 6; i++) {
      const y = .149 + .32 * i
      b.box(0, y, 0, .3, .022, .3, color)
      if (i === 5) plant(b, 0, y + .011, 0, .28)
      else for (let j = 0; j < 3; j++) b.box(0, y + .042 + j * .059, 0, .246, .057, .209, j === 2 ? '#c1bfad' : '#f6f1e8', .019)
    }
  } else {
    for (const x of [-.174, .174]) for (const z of [-.132, .132]) {
      b.oval(x, .034, z, .035, .034, .021, '#888885')
      b.cylinder(x, .402, z, .013, .013, .68, color)
    }
    for (const y of [.12, .406, .69]) {
      b.box(0, y, 0, .45, .05, .35, color, .023)
      for (const s of [-1, 1]) {
        b.box(0, y + .039, s * .169, .437, .081, .011, color, .005)
        b.box(s * .219, y + .039, 0, .011, .081, .33, color, .005)
      }
    }
  }
}

// Build each shape in a unit cube so changing dimensions never changes its anchor.
function customShape(b: Builder, product: CustomProduct, finish: Finish, color?: string) {
  const wood = b.materials.wood(color ?? finish.wood)
  const fabric = b.materials.fabric(color ?? finish.fabric)
  switch (product.type) {
    case 'Table':
      b.box(0, .965, 0, 1, .07, 1, wood, .012)
      for (const x of [-.431, .431]) for (const z of [-.42, .42]) {
        b.box(x, .465, z, .054, .93, .069, wood, .009)
      }
      break
    case 'Cabinet':
      b.box(0, .5, -.026, 1, 1, .948, wood, .006)
      for (const x of [-.25, .25]) {
        b.box(x, .514, .472, .49, .96, .048, wood, .006)
        b.box(x * .2, .53, .498, .068, .013, .004, '#4e4b45')
      }
      break
    case 'Sofa':
      b.box(0, .195, 0, 1, .39, 1, fabric, .04)
      b.box(0, .68, -.383, .985, .64, .234, fabric, .067)
      for (const s of [-1, 1]) {
        b.box(s * .449, .474, .07, .102, .422, .86, fabric, .034)
        b.box(s * .198, .446, .129, .39, .186, .742, fabric, .045)
        b.box(s * .198, .739, -.196, .387, .45, .186, fabric, .068)
      }
      break
    case 'Bed':
      b.box(0, .19, 0, 1, .38, 1, wood, .015)
      b.box(0, .68, -.47, 1, .64, .06, wood, .02)
      b.box(0, .47, .03, .965, .18, .934, '#fbf7f0', .04)
      b.box(0, .552, .152, .994, .14, .695, fabric, .037)
      for (const x of [-.235, .235]) b.box(x, .614, -.323, .432, .148, .186, '#f4ede3', .066)
      break
    case 'Rug':
      b.box(0, .5, 0, 1, 1, 1, b.materials.surface(color ?? finish.accent, 'hessian_380'), .015)
      break
    case 'Block':
      b.box(0, .5, 0, 1, 1, 1, color ?? finish.wood, .008)
  }
  const group = b.build()
  group.scale.set(product.width / 100, product.height / 100, product.depth / 100)
  return group
}

export function furniture(materials: Materials, item: Item, finish: Finish) {
  const b = new Builder(materials)
  const { model, color } = item
  switch (model) {
    case 'custom': return customShape(b, item.custom!, finish, color)
    case 'kivik': sofa(b, finish, color ?? finish.fabric); break
    case 'komma': komma(b, color ?? '#f3efe6'); break
    case 'poang': poang(b, finish, color ?? finish.accent); break
    case 'strandmon': wingChair(b, finish, color); break
    case 'lisabo': diningChair(b, color ?? finish.wood); break
    case 'tarno': case 'tarnoChair': tarno(b, color ?? '#aa6d43', model === 'tarnoChair'); break
    case 'stockholm': table(b, model, color ?? '#96603f'); break
    case 'gladom': table(b, model, color ?? finish.accent); break
    case 'lisaboTable': case 'tonstad': table(b, model, color ?? finish.wood); break
    case 'docksta': case 'lack': case 'micke': table(b, model, color ?? '#faf7ee'); break
    case 'kallax': case 'billy': shelves(b, item, color ?? finish.wood); break
    case 'kleppstad': case 'enhet': case 'raskog': storage(b, item, color ?? '#eee8dd'); break
    case 'besta': storage(b, item, color ?? finish.wood); break
    case 'bestaDoors': bestaDoors(b, color ?? '#795842'); break
    case 'slattum': bed(b, model, finish, color ?? '#5a5857'); break
    case 'tarnkullen': bed(b, model, finish, color ?? finish.fabric); break
    case 'tarva': bed(b, model, finish, color ?? finish.wood); break
    case 'fejka': palm(b, color ?? '#ba976d'); break
    case 'monstera': monstera(b, color ?? '#bc7050'); break
    case 'arstid': {
      const brass = materials.surface('#ae8b55', '', .51)
      b.cylinder(0, .02, 0, .122, .14, .04, brass)
      b.cylinder(0, .656, 0, .013, .013, 1.28, brass)
      b.cylinder(0, 1.386, 0, .104, .18, .328, color ?? materials.glow, 40)
      b.cylinder(0, 1.551, 0, .096, .096, .003, '#e3d3b7')
      break
    }
    case 'lohals': {
      const mat = materials.surface(color ?? '#decaab', 'hessian_380')
      b.box(0, .008, 0, 2.272, .013, 1.6, mat, .005)
      const thread = materials.fabric('#f1e3cc')
      for (const side of [-1, 1]) {
        for (const dx of [0, .018, .062]) {
          b.box(0, .015, side * (.763 - dx), 2.23 - 2 * dx, .002, .008, thread)
          b.box(side * (1.113 - dx), .015, 0, .008, .002, 1.526 - 2 * dx, thread)
        }
        for (let j = 0; j < 79; j++) b.box(1.142 * side, .007, j * .02 - .78, .016, .004, .011, thread)
      }
      break
    }
  }
  return b.build()
}
