import { BufferGeometry, DoubleSide, Float32BufferAttribute, SphereGeometry, Vector3, type Material } from 'three'
import { Builder, type Point } from '../geometry.ts'
import { randomSequence } from '../materials.ts'

const clays = ['#d4b28b', '#ede1c7', '#986745', '#6a7154', '#676351']
const greens = ['#345834', '#4b6b37', '#67874a', '#7f9a4f', '#37552b', '#608143']

// A softened superellipsoid gives upholstery a bulging face and pinched corners.
export function cushion(b: Builder, center: Point, size: Point, fabric: Material, power = .36) {
  const shape = new SphereGeometry(1, 36, 24)
  const p = shape.getAttribute('position')
  const curve = (v: number) => Math.abs(v) < 1e-6 ? 0 : Math.sign(v) * Math.abs(v) ** power
  for (let i = 0; i < p.count; i++) {
    const x = curve(p.getX(i)), y = curve(p.getY(i)), z = curve(p.getZ(i))
    const fold = .014 * Math.sin(20 * x + 3 * z) * Math.sin(6 * z + 2 * y)
    p.setXYZ(i, x * size[0] / 2, (y + fold) * size[1] / 2, z * size[2] / 2)
  }
  shape.computeVertexNormals()
  return b.mesh(shape, fabric, ...center)
}

export function books(b: Builder, x: number, y: number, z: number, count: number, flat = false) {
  const covers = ['#efe5cf', '#ce7b4c', '#425648', '#b69d79', '#f7f3e7', '#3a3933', '#7c9287']
  const rnd = randomSequence(Math.floor(x * 175 + z * 40))
  let offset = 0
  for (let i = 0; i < count; i++) {
    const width = .024 + rnd() * .025, h = .18 + rnd() * .075
    const cover = covers[(i + 2 * count) % covers.length]
    if (flat) {
      b.box(x, y + offset + width / 2, z, .24, width, .164, cover, .002).rotation.y = rnd() * .3
    } else {
      b.box(x + offset + width / 2, y + h / 2, z, width, h, .175, cover, .002)
      b.box(x + offset + width / 2, y + h * .77, z + .088, width * .8, .009, .002, '#e8d8bc')
    }
    offset += width + .002
  }
}

export function vase(b: Builder, x: number, y: number, z: number, h: number, color = '#f6f1e7') {
  b.oval(x, y + h * .385, z, h * .32, h * .415, h * .32, color)
  b.cylinder(x, y + h * .8, z, h * .15, h * .18, h * .4, color)
  b.cylinder(x, y + h * 1.005, z, h * .12, h * .12, .003, '#675646')
}

function leaf(b: Builder, root: Point, end: Point, width: number, arch: number, color: string) {
  const dx = end[0] - root[0], dz = end[2] - root[2]
  const across = new Vector3(-dz, 0, dx).normalize()
  const vertices: number[] = [], indices: number[] = [], uv: number[] = []
  for (let i = 0; i <= 7; i++) {
    const t = i / 7, lift = Math.sin(t * Math.PI)
    for (let j = -1; j <= 1; j++) {
      const w = j * width * lift ** .77
      vertices.push(root[0] + dx * t + w * across.x,
        root[1] + (end[1] - root[1]) * t + arch * lift - Math.abs(w) * .27,
        root[2] + dz * t + w * across.z)
      uv.push((j + 1) / 2, t)
      if (i < 7 && j < 1) {
        const a = i * 3 + j + 1
        indices.push(a, a + 1, a + 3, a + 1, a + 4, a + 3)
      }
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const material = b.materials.surface(color)
  material.side = DoubleSide
  b.mesh(geo, material, 0, 0, 0)
}

export function plant(b: Builder, x: number, y: number, z: number, height: number, pot = '#e6d9c9') {
  const random = randomSequence(Math.floor(height * 123 + x * 12))
  const radius = Math.min(height * .24, .16), base = radius * 1.52
  b.cylinder(x, y + base / 2, z, radius, radius * .76, base, pot)
  b.cylinder(x, y + base * .97, z, radius * 1.04, radius * 1.04, .08 * base, pot)
  b.cylinder(x, y + base * 1.013, z, radius * .91, radius * .91, .004, '#463628')
  const n = height > .5 ? 26 : 17
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, t = i / n
    const spread = (.44 - t * .23) * (.63 + random() * .37) * height
    const dx = Math.cos(a) * spread, dz = Math.sin(a) * spread
    const h = (height - base) * (.16 + .8 * t)
    const start: Point = [x + dx * .14, y + base + h * .52, z + dz * .14]
    b.leg([x, y + base, z], start, height * .007, height * .005, greens[0])
    leaf(b, start, [x + dx, y + base + h, z + dz], height * (.05 + random() * .04),
      height * (.08 + .04 * random()), greens[i % greens.length])
  }
}

export function monstera(b: Builder, color: string) {
  const clay = b.materials.surface(color)
  b.cylinder(0, .105, 0, .095, .072, .21, clay)
  b.cylinder(0, .196, 0, .098, .098, .031, clay)
  b.cylinder(0, .212, 0, .087, .087, .005, '#443322')
  const random = randomSequence(86)
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, dx = Math.cos(a), dz = Math.sin(a)
    const rise = .39 + i * .039
    const spread = .088 + random() * .113
    const base: Point = [dx * spread, rise, dz * spread]
    b.tube([[.032 * dx, .208, .032 * dz], [.068 * dx, .256 + (rise - .37) * .67, .068 * dz], base], .005, greens[0])
    const length = .196 + .106 * random()
    const tip: Point = [base[0] + dx * length, rise - .083 * random(), base[2] + dz * length]
    const tone = greens[i % 5]
    leaf(b, base, tip, .057, .045, tone)
    for (let j = 0; j < 5; j++) {
      const t = j / 5
      const w = (.117 - t * .059) * (1 - .57 * t)
      const from: Point = [base[0] + dx * length * t, rise + .038 * Math.sin(Math.PI * t), base[2] + dz * length * t]
      for (const s of [-1, 1]) {
        leaf(b, from, [from[0] + dx * .082 + dz * w * s, from[1] - .015 - t * .032,
          from[2] + dz * .082 - dx * w * s], .049 - t * .021, .016, tone)
      }
    }
  }
}

export function palm(b: Builder, color: string) {
  const random = randomSequence(42)
  const pot = b.materials.surface(color, 'hessian_380')
  b.cylinder(0, .107, 0, .095, .081, .214, pot)
  for (let j = 0; j < 6; j++) b.cylinder(0, .03 + j * .035, 0, .084 + j * .0026, .084 + j * .0026, .006, '#ddbf96')
  b.cylinder(0, .216, 0, .09, .09, .006, '#453a29')
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, t = i / 12
    const reach = (.45 - .32 * t) * (.85 + random() * .15)
    const y = .4 + .58 * t, arch = .22 - .16 * t
    const point = (p: number): Point => [
      Math.cos(a) * reach * p, .22 + p * y + Math.sin(p * Math.PI) * arch,
      Math.sin(a) * reach * p,
    ]
    b.tube([point(0), point(.33), point(.66), point(1)], .004, greens[1])
    for (let j = 0; j < 9; j++) {
      const p = .32 + .065 * j, len = .055 + .105 * Math.sin((j + 1) / 10 * Math.PI)
      const start = point(p)
      for (const sign of [-1, 1]) {
        const dir = a + sign * .85
        const end: Point = [start[0] + Math.cos(dir) * len, start[1] + len * (t - p + .3),
          start[2] + Math.sin(dir) * len]
        leaf(b, start, end, .016, .038, greens[(i + (j % 2)) % greens.length])
      }
    }
  }
}

export function readingLight(b: Builder, x: number, y: number, z: number) {
  const brass = b.materials.surface('#bd9860', '', .42)
  b.cylinder(x, y + .014, z, .086, .09, .028, brass)
  b.cylinder(x, y + .13, z, .011, .011, .25, brass)
  b.oval(x, y + .27, z, .109, .11, .109, b.materials.glow)
}

export function ceramics(b: Builder, x: number, y: number, z: number) {
  for (let i = 0; i < 3; i++) vase(b, x + .135 * i, y, z, [.23, .155, .18][i], clays[i])
}
