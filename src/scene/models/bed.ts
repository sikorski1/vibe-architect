import { DoubleSide, PlaneGeometry } from 'three'
import { products, type Model } from '../../data/catalog.ts'
import type { Finish } from '../../data/finishes.ts'
import type { Builder } from '../geometry.ts'
import { cushion } from './details.ts'

// Fabric folds down over the sides of the mattress. Separate layers preserve
// the profile of the bedding even from a low camera angle.
function blanket(b: Builder, width: number, y: number, z: number, length: number, color: string, throwLayer: boolean) {
  const shape = new PlaneGeometry(1, 1, 72, 48)
  const p = shape.getAttribute('position')
  const overhang = Math.min(.108, (width - 1.6) / 2 - .008)
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = -p.getY(i)
    const edge = Math.max(0, Math.abs(u) - .71) / .29
    const reach = overhang * (throwLayer ? 1 : .64) * Math.sin(edge * Math.PI * .5)
    const x = Math.sign(u) * (Math.min(.8, .8 * Math.abs(u) / .71) + reach)
    const depth = v * length + .01 * Math.cos(5 * u) + .007 * Math.sin(17 * u + v)
    // Both layers follow the same creases at a given point on the mattress.
    const along = (z + depth - .31) / 1.372
    const fold = .008 * Math.cos(18 * u + 2.5 * Math.sin(7 * along)) + .005 * Math.sin(23 * along + 7 * u)
    const drop = edge ** 1.52 * (throwLayer ? .296 : .198)
    const raised = .012 * Math.cos(10 * along) - .013 * u ** 2 + fold
    p.setXYZ(i, x + .008 * edge * Math.sin(36 * v), raised - drop, depth)
  }
  shape.computeVertexNormals()
  const material = b.materials.fabric(color)
  material.side = DoubleSide
  b.mesh(shape, material, 0, y, z)
}

export function bed(b: Builder, model: Model, finish: Finish, color: string) {
  const { width, depth, height } = products[model]
  const w = width / 100, d = depth / 100, h = height / 100
  const pine = model === 'tarva'
  const material = pine ? b.materials.wood(color) : b.materials.fabric(color)
  if (pine) {
    for (const x of [-.79, 0, .79]) b.box(x, .54, -.994, .063, .76, .055, material, .006)
    for (const y of [.404, .555, .717, .877]) b.box(0, y, -1.02, w, .081, .046, material, .004)
  } else {
    b.box(0, (h + .16) / 2, -d / 2 + .042, w, h - .16, .084, material, .041)
    b.box(0, (h + .31) / 2, -d / 2 + .086, w - .073, h - .37, .034, material, .016)
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    b.box(x * (w * .5 - .047), .153, z * (d * .5 - .058), .057, .306, .06, pine ? material : '#544437')
  }
  b.box(0, .273, 0, w, .177, d, material, .019)
  if (model === 'tarnkullen') b.box(0, .208, .006, w - .01, .367, d - .015, material, .042)
  b.box(0, .446, .018, 1.6, .24, 2, b.materials.fabric('#faf5eb'), .056)
  cushion(b, [0, .56, .271], [1.617, .122, 1.483], b.materials.fabric('#ede8dc'), .153)
  blanket(b, w, .656, .31, 1.372, '#f5f0e5', false)
  cushion(b, [0, .674, -.348], [1.64, .106, .203], b.materials.fabric('#fffaf1'), .23)
  blanket(b, w, .693, .557, .552, finish.accent, true)
  cushion(b, [0, .717, .308], [Math.min(w, 1.71), .052, .08], b.materials.fabric(finish.accent), .22)
  for (const s of [-1, 1]) {
    const pillow = cushion(b, [s * .392, .683, -.737], [.742, .193, .446], b.materials.fabric('#fffaf3'), .451)
    pillow.rotation.set(.347, .05 * s, .065 * s)
    cushion(b, [s * .293, .743, -.496], [.497, .16, .377], b.materials.fabric(finish.accent), .429)
      .rotation.set(.791, -.07 * s, .1 * s)
  }
  cushion(b, [.021, .726, -.362], [.544, .144, .244], b.materials.fabric('#d6ae81'), .401).rotation.x = .754
}
