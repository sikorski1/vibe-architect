import type { Finish } from '../../data/finishes.ts'
import type { Builder } from '../geometry.ts'
import { cushion } from './details.ts'

export function sofa(b: Builder, finish: Finish, color: string) {
  const fabric = b.materials.fabric(color)
  const linen = b.materials.fabric('#faf2dd')
  const accent = b.materials.fabric(finish.accent)
  b.box(0, .068, 0, 2.12, .09, .82, '#514433')
  b.box(0, .19, 0, 2.26, .255, .945, fabric, .037)
  b.box(0, .47, -.392, 1.84, .505, .166, fabric, .04)
  for (const sign of [-1, 1]) {
    b.box(sign * 1.019, .332, 0, .242, .522, .95, fabric, .043)
    cushion(b, [sign * .45, .365, .081], [.896, .176, .785], fabric, .19)
    cushion(b, [sign * .45, .62, -.239], [.89, .418, .265], fabric, .26).rotation.x = -.168
    const pillow = cushion(b, [sign * .711, .606, .015], [.386, .389, .165], accent, .47)
    pillow.rotation.set(-.35, -sign * .32, -sign * .18)
  }
  cushion(b, [.521, .581, .118], [.344, .344, .171], linen, .47).rotation.set(-.48, -.28, .18)
  cushion(b, [-.488, .56, .123], [.393, .269, .142], b.materials.fabric('#b16b47'), .43).rotation.set(-.54, .31, -.12)
}

export function komma(b: Builder, color: string) {
  const fabric = b.materials.fabric(color)
  for (const x of [-.92, .92]) for (const z of [-.48, .48]) b.cylinder(x, .015, z, .018, .018, .03, '#2a2a2a')
  for (const x of [-.502, .502]) {
    b.box(x, .235, -.003, .996, .41, 1.114, fabric, .04)
    b.box(x, .638, -.393, .996, .444, .317, fabric, .045)
    b.box(x, .591, -.154, .741, .308, .188, fabric, .063)
    // Closely spaced corduroy ribs across the two seats, backs and lumbar pillows.
    for (let k = -16; k <= 16; k++) {
      const px = x + k * .0288
      b.tube([[px, .063, .528], [px, .084, .543], [px, .13, .5446], [px, .337, .5446], [px, .376, .543], [px, .41, .533],
        [px, .429, .501], [px, .429, .43], [px, .429, -.245]], .015, fabric)
      b.tube([[px, .438, -.252], [px, .488, -.245], [px, .779, -.245],
        [px, .823, -.255], [px, .8435, -.288], [px, .8435, -.339], [px, .8435, -.495]], .015, fabric)
      if (Math.abs(k) <= 11) {
        b.tube([[px, .458, -.117], [px, .498, -.071], [px, .68, -.071],
          [px, .725, -.097], [px, .732, -.213]], .015, fabric)
      }
    }
  }
}

export function poang(b: Builder, finish: Finish, color: string) {
  const wood = b.materials.wood(finish.wood)
  const fabric = b.materials.fabric(color)
  for (const sign of [-1, 1]) {
    const x = .309 * sign
    b.box(x, .022, -.049, .06, .04, .685, wood, .008)
    b.box(x, .278, .247, .06, .51, .042, wood, .012).rotation.x = -.147
    b.box(x, .566, .042, .061, .041, .419, wood, .012).rotation.x = -.088
    b.box(x, .55, .227, .06, .051, .067, wood, .018).rotation.x = .48
    b.box(x, .452, -.093, .045, .032, .483, wood, .006).rotation.x = -.71
  }
  b.box(0, .327, .063, .582, .049, .584, wood, .015).rotation.x = -.12
  b.box(0, .645, -.296, .572, .678, .04, wood, .009).rotation.x = -.29
  cushion(b, [0, .401, .125], [.558, .107, .564], fabric, .27).rotation.x = -.121
  cushion(b, [0, .642, -.224], [.56, .57, .128], fabric, .28).rotation.x = -.29
  cushion(b, [0, .918, -.289], [.566, .16, .182], fabric, .34).rotation.x = -.29
}

export function wingChair(b: Builder, finish: Finish, color?: string) {
  const wood = b.materials.wood(finish.wood)
  const fabric = color ? b.materials.fabric(color) : b.materials.surface('#a08a75', 'wool_boucle')
  for (const sign of [-1, 1]) {
    for (const dir of [-1, 1]) b.leg([sign * .308, 0, dir * .32], [sign * .29, .225, dir * .29], .025, .04, wood)
    b.box(sign * .325, .405, .049, .171, .448, .816, fabric, .082)
    cushion(b, [sign * .313, .741, -.214], [.144, .517, .415], fabric, .42).rotation.x = -.137
  }
  b.box(0, .283, 0, .65, .206, .862, fabric, .051)
  cushion(b, [0, .409, .14], [.505, .141, .676], fabric, .25)
  cushion(b, [0, .665, -.309], [.654, .691, .242], fabric, .29).rotation.x = -.183
  for (let i = -1; i <= 1; i++) for (let j = 0; j < 2; j++) {
    b.oval(i * .154, .69 + .151 * j, -.193 - .026 * j, .017, .012, .017, fabric)
  }
}

export function diningChair(b: Builder, color: string) {
  const wood = b.materials.wood(color)
  for (const sign of [-1, 1]) {
    b.leg([.205 * sign, 0, .217], [.17 * sign, .445, .178], .014, .026, wood)
    b.leg([.204 * sign, 0, -.219], [.17 * sign, .445, -.16], .014, .026, wood)
    b.leg([.17 * sign, .412, -.16], [.18 * sign, .764, -.223], .019, .015, wood)
  }
  b.box(0, .427, .043, .44, .046, .421, wood, .022)
  b.box(0, .716, -.221, .46, .164, .042, wood, .02).rotation.x = -.151
}

export function tarno(b: Builder, color: string, chair: boolean) {
  const wood = b.materials.wood(color), metal = '#353c39'
  const w = chair ? .39 : .55, d = chair ? .28 : .54, h = chair ? .45 : .7
  const n = chair ? 5 : 8
  const front = chair ? .065 : 0
  for (let i = 0; i < n; i++) {
    const gap = .01
    const slat = (d - (n - 1) * gap) / n
    b.box(0, h - .012, front - d / 2 + slat / 2 + i * (slat + gap), w, .024, slat, wood, .004)
  }
  for (const s of [-1, 1]) {
    const x = s * w * .384
    const z = chair ? .17 : .234
    b.leg([x, .008, z], [x, h - .022, -.46 * d + front], .012, .012, metal)
    b.leg([x * .9, .008, -z], [x * .9, h - .022, .4 * d + front], .012, .012, metal)
    if (chair) {
      b.leg([x, .395, -.093], [x, .78, -.188], .012, .012, metal)
      b.box(0, .684 + s * .062, -.144 - s * .015, w, .082, .026, wood, .005).rotation.x = -.227
    }
    b.box(0, h * .32, s * z * .383, w * .74, .015, .015, metal)
  }
  if (!chair) {
    for (const s of [-1, 1]) {
      const x = .073 * s, z = .127 * s
      b.cylinder(x, .708, z, .074, .063, .015, '#ece4d0')
      b.cylinder(x, .754, z, .046, .032, .077, '#faf9f0')
      b.cylinder(x, .793, z, .04, .04, .001, '#664031')
      b.tube([[x, .777, z], [x + .066, .773, z], [x + .035, .73, z]], .006, '#faf9f0')
    }
  }
}
