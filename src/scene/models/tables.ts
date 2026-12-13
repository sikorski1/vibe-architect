import type { Model } from '../../data/catalog.ts'
import type { Builder } from '../geometry.ts'
import { books, plant, readingLight, vase } from './details.ts'

export function table(b: Builder, model: Model, color: string) {
  const wood = b.materials.wood(color)
  switch (model) {
    case 'stockholm': {
      b.cylinder(0, .383, 0, .9, .896, .034, wood, 56).scale.z = .59 / 1.8
      b.box(0, .179, 0, 1.15, .023, .36, wood, .01)
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        b.leg([x * .633, 0, z * .18], [x * .58, .38, z * .149], .019, .029, wood)
      }
      books(b, -.365, .4, .005, 2, true)
      vase(b, .33, .4, -.022, .17, '#ad7850')
      plant(b, .17, .4, .021, .246)
      return
    }
    case 'lack':
      b.box(0, .424, 0, .9, .052, .55, color, .006)
      b.box(0, .152, 0, .79, .023, .54, color)
      for (const x of [-.42, .42]) for (const z of [-.244, .244]) b.box(x, .2, z, .054, .4, .054, color)
      books(b, .18, .45, 0, 2, true)
      return
    case 'lisaboTable':
      b.box(0, .718, 0, 1.4, .044, .78, wood, .02)
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        b.leg([x * .668, 0, z * .357], [x * .565, .715, z * .291], .022, .037, wood)
      }
      plant(b, 0, .74, 0, .34)
      return
    case 'docksta':
      b.cylinder(0, .732, 0, .515, .513, .036, color, 56)
      b.cylinder(0, .024, 0, .29, .319, .048, color, 36)
      b.cylinder(0, .078, 0, .071, .268, .066, color)
      b.cylinder(0, .385, 0, .067, .055, .581, color)
      b.cylinder(0, .66, 0, .235, .066, .116, color)
      plant(b, 0, .75, .012, .304, '#9d6d49')
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + Math.PI / 4
        const x = .328 * Math.cos(a), z = .328 * Math.sin(a)
        b.cylinder(x, .754, z, .146, .146, .007, '#c2a987')
        b.cylinder(x, .766, z, .117, .096, .017, '#fcf5e8')
        b.cylinder(x, .777, z, .087, .087, .008, '#ece7d9')
      }
      return
    case 'gladom':
      b.cylinder(0, .502, 0, .222, .222, .009, color, 36)
      b.cylinder(0, .511, 0, .225, .223, .037, color, 40)
      b.cylinder(0, .531, 0, .219, .219, .003, b.materials.surface(color, '', .16), 40)
      for (const x of [-.152, .152]) for (const z of [-.152, .152]) b.cylinder(x, .25, z, .009, .009, .5, color, 8)
      for (const s of [-1, 1]) b.box(0, .041, 0, .434, .015, .012, color).rotation.y = s * Math.PI / 4
      return
    case 'tonstad':
      b.box(0, .575, 0, .4, .03, .4, wood, .009)
      b.box(0, .466, -.01, .36, .19, .353, wood, .007)
      b.box(0, .463, .175, .337, .178, .027, wood, .004)
      b.box(0, .124, 0, .367, .027, .367, wood)
      for (const x of [-.18, .18]) for (const z of [-.18, .18]) b.cylinder(x, .285, z, .019, .018, .57, wood, 12)
      readingLight(b, 0, .59, -.043)
      return
    case 'micke':
      b.box(0, .728, 0, 1.05, .044, .5, color, .005)
      b.box(-.36, .36, 0, .317, .72, .467, color, .004)
      b.box(-.36, .308, .239, .297, .527, .019, color, .004)
      b.box(0, .661, 0, .997, .098, .453, color)
      b.box(.501, .016, 0, .029, .032, .465, color)
      for (const s of [-1, 1]) b.box(.501, .37, s * .216, .029, .733, .028, color)
      books(b, .291, .75, -.07, 3, true)
      plant(b, -.38, .75, -.086, .291)
  }
}
