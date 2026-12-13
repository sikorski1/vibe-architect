import { ExtrudeGeometry, LatheGeometry, Path, Shape, Vector2, type Material } from 'three'
import type { FixtureId } from '../../data/apartment.ts'
import type { Finish } from '../../data/finishes.ts'
import type { Builder } from '../geometry.ts'
import { books, plant, vase } from '../models/details.ts'

const porcelain = '#fffdf8'
const dark = '#292c2c'

function recessedTop(b: Builder, center: [number, number, number], width: number, depth: number,
  opening: [number, number], radius: number, height: number, material: Material, offset = [0, 0]) {
  const top = new Shape()
  top.moveTo(-width / 2, -depth / 2)
  top.lineTo(width / 2, -depth / 2)
  top.lineTo(width / 2, depth / 2)
  top.lineTo(-width / 2, depth / 2)
  top.closePath()
  const hole = new Path()
  const x = opening[0] / 2 - radius, z = opening[1] / 2 - radius
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2
    hole.absarc(offset[0] + (i === 0 || i === 3 ? x : -x), offset[1] + (i < 2 ? z : -z), radius, angle, angle + Math.PI / 2)
  }
  hole.closePath()
  top.holes.push(hole)
  const geometry = new ExtrudeGeometry(top, { depth: height, bevelThickness: .005, bevelSize: .005, bevelSegments: 2 })
  geometry.rotateX(-Math.PI / 2)
  b.mesh(geometry, material, center[0], center[1] - height, center[2])
}

export function kitchen(b: Builder, finish: Finish, ids: FixtureId[]) {
  const brass = b.materials.surface('#bd9860', '', .52)
  const oak = b.materials.wood(finish.wood)
  const counter = b.materials.floor('limestone')
  const base = finish.accent

  // Hob run ends at the utility shaft. The sink faces the bathroom partition.
  if (ids.includes('hob')) {
    b.box(4.115, .085, 5.37, 1.8, .17, .51, '#71695c')
    b.box(4.115, .494, 5.36, 1.821, .783, .563, base, .007)
    b.box(4.115, .903, 5.34, 1.83, .052, .62, counter, .007)
    for (const x of [3.504, 4.724]) {
      for (const y of [.251, .541, .799]) {
        b.box(x, y, 5.065, .598, y === .799 ? .184 : .287, .036, base, .004)
        b.box(x, y + .048, 5.04, .242, .014, .022, brass, .004)
      }
    }
    b.box(4.114, .49, 5.063, .594, .77, .039, dark, .005)
    b.box(4.114, .413, 5.039, .511, .374, .012, '#414746', .005)
    b.box(4.114, .688, 5.006, .505, .031, .059, '#aaaba2', .009)
    b.box(4.114, .943, 5.339, .59, .023, .514, dark, .009)
    for (const x of [3.981, 4.249]) for (const z of [5.218, 5.459]) {
      const radius = (x < 4.1) === (z < 5.34) ? .103 : .082
      b.cylinder(x, .957, z, radius, radius, .005, '#7b7f7b')
      b.cylinder(x, .96, z, radius - .008, radius - .008, .004, '#333737')
    }
    plant(b, 3.376, .935, 5.46, .33, '#b1764a')
    b.cylinder(4.738, .953, 5.389, .183, .18, .046, oak)
    vase(b, 4.716, .967, 5.389, .19, '#ece4cc')
  }

  if (ids.includes('fridge')) {
    b.box(5.681, 1.072, 2.973, .608, 2.14, .613, oak, .019)
    for (const [y, h] of [[.433, .671], [1.451, 1.347]]) {
      b.box(5.409, y, 2.973, .058, h, .609, base, .009)
      b.box(5.368, y + (y < 1 ? .194 : -.433), 3.184, .033, .219, .017, brass, .003)
    }
  }
  if (!ids.includes('sink')) return
  b.box(5.72, .071, 4.16, .494, .132, 1.736, '#665e50')
  b.box(5.704, .432, 4.16, .538, .654, 1.752, oak)
  b.box(5.704, .816, 4.757, .538, .113, .554, oak)
  b.box(5.704, .816, 3.609, .538, .113, .65, oak)
  recessedTop(b, [5.682, .923, 4.16], .606, 1.748, [.408, .53], .036, .054, counter, [0, -.037])
  for (let i = 0; i < 3; i++) {
    const z = 3.575 + i * .585
    b.box(5.413, .49, z, .043, .751, .576, oak, .003)
    b.box(5.375, .801, z, .036, .015, .224, brass, .004)
  }
  const sink = b.materials.surface('#a7aeaa', '', .25)
  recessedTop(b, [5.682, .934, 4.197], .441, .564, [.377, .493], .037, .152, sink)
  b.box(5.682, .776, 4.197, .417, .024, .533, sink)
  b.cylinder(5.716, .791, 4.158, .031, .008, .004, dark)
  b.tube([[5.907, .926, 4.188], [5.907, 1.197, 4.188], [5.86, 1.249, 4.188],
    [5.756, 1.249, 4.188], [5.701, 1.182, 4.188]], .014, dark)
  const jar = '#ebe4d8'
  for (let i = 0; i < 3; i++) {
    const h = .14 + i * .032
    b.cylinder(5.84, .93 + h * .5, 3.424 + i * .158, .064, .064, h, jar)
    b.cylinder(5.84, .93 + h, 3.424 + i * .158, .067, .067, .021, oak)
  }
}

export function upperKitchen(b: Builder, finish: Finish, side: boolean) {
  const oak = b.materials.wood(finish.wood)
  for (let i = 0; i < 3; i++) {
    if (side) {
      b.box(5.798, 1.871, 3.566 + i * .587, .379, .811, .581, oak, .003)
      b.box(5.801, 1.458, 3.566 + i * .587, .355, .009, .575, b.materials.glow)
    } else {
      b.box(3.507 + i * .61, 1.885, 5.459, .604, .794, .373, oak, .004)
      b.box(3.507 + i * .61, 1.483, 5.46, .58, .015, .342, b.materials.glow)
    }
  }
}

export function bathroom(b: Builder, finish: Finish, ids: FixtureId[]) {
  const steel = b.materials.surface('#a7a5a3', '', .59)
  const wood = b.materials.wood(finish.wood)
  if (ids.includes('tub')) {
    b.box(7.475, .081, 5.285, 2.028, .162, .73, porcelain, .009)
    recessedTop(b, [7.475, .556, 5.285], 2.019, .718, [1.587, .565], .126, .398, b.materials.surface(porcelain), [-.078, 0])
    b.cylinder(6.754, .166, 5.275, .032, .032, .009, steel)
    b.cylinder(6.523, 1.191, 5.53, .014, .014, 1.28, steel)
    b.tube([[6.523, 1.815, 5.53], [6.523, 1.931, 5.53], [6.585, 1.977, 5.469], [6.742, 1.977, 5.31]], .014, steel)
    b.cylinder(6.742, 1.959, 5.31, .092, .114, .035, steel)
    for (let i = 0; i < 3; i++) {
      b.box(8.336, .593 + .059 * i, 5.37, .231, .057, .32,
        b.materials.fabric(i === 1 ? finish.accent : '#f7f0e2'), .018)
    }
    b.tube([[6.529, .556, 5.342], [6.529, .718, 5.342], [6.667, .718, 5.342], [6.688, .68, 5.342]], .018, steel)
    for (const z of [5.227, 5.434]) b.cylinder(6.538, .598, z, .031, .031, .082, steel)
  }
  if (ids.includes('vanity')) {
    b.box(8.264, .501, 4.335, .447, .571, .96, wood, .008)
    b.box(8.247, .828, 4.335, .494, .087, .992, porcelain, .014)
    for (const y of [.356, .648]) {
      b.box(8.028, y, 4.335, .037, .283, .951, wood, .005)
      b.box(8.001, y + .089, 4.335, .032, .017, .226, dark)
    }
    const profile = [[0, 0], [.142, 0], [.2, .095], [.2, .123], [.181, .125], [.143, .045], [.08, .022], [0, .022]]
    const basin = new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), 48)
    b.mesh(basin, porcelain, 8.232, .87, 4.345).scale.z = 1.49
    b.cylinder(8.232, .896, 4.345, .019, .019, .007, steel)
    b.tube([[8.456, .865, 4.354], [8.456, 1.112, 4.354], [8.33, 1.112, 4.354], [8.31, 1.099, 4.354]], .012, dark)
    plant(b, 8.29, .872, 3.995, .239)
  }
  if (ids.includes('toilet')) {
    b.box(6.208, .394, 4.352, .219, .765, .386, porcelain, .049)
    b.oval(6.506, .269, 4.352, .28, .167, .193, porcelain)
    b.oval(6.518, .418, 4.352, .279, .039, .195, porcelain)
    b.cylinder(6.206, .783, 4.352, .027, .027, .013, steel)
  }
  if (!ids.includes('bathMat')) return
  b.box(7.414, .006, 4.34, .581, .012, .868, b.materials.fabric(finish.accent), .005)
  for (let i = 0; i < 4; i++) {
    b.box(7.414, .013, 3.96 + i * .047, .566, .002, .008, '#d5d8c6')
  }
}

export function hallway(b: Builder, finish: Finish, ids: FixtureId[]) {
  const oak = b.materials.wood(finish.wood)
  if (ids.includes('console')) {
    b.box(5.967, .782, 1.465, 1.069, .059, .216, oak, .008)
    plant(b, 5.607, .814, 1.461, .311)
    books(b, 6.241, .812, 1.467, 2, true)
  }
  if (!ids.includes('hallDecor')) return
  b.box(4.14, .005, .581, .824, .01, .582, b.materials.fabric('#baa27d'), .004)
  for (let j = 0; j < 6; j++) b.box(4.14, .012, .385 + .075 * j, .789, .004, .011, '#806956')
}
