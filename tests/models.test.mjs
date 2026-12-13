import test from 'node:test'
import assert from 'node:assert/strict'
import { accessSync } from 'node:fs'
import { Box3, Vector3 } from 'three'
import { productPhoto, products, models, shapes } from '../src/data/catalog.ts'
import { emptyDesign, initialDesign, applyFinish } from '../src/data/design.ts'
import { disposeGeometry } from '../src/scene/geometry.ts'
import { Materials } from '../src/scene/materials.ts'
import { flooring } from '../src/scene/rooms/structure.ts'
import { architecture } from '../src/scene/rooms/walls.ts'
import { furniture } from '../src/scene/models/furniture.ts'

test('all product links and local thumbnails exist', () => {
  const links = new Set()
  for (const model of models) {
    const product = products[model]
    assert.ok(product.url.startsWith('https://'), model)
    if (product.brand === 'IKEA') assert.ok(product.url.startsWith('https://www.ikea.com/pl/pl/p/'), model)
    links.add(product.url)
    accessSync(new URL(productPhoto(model)))
  }
  assert.equal(links.size, models.length)
})

test('rendered models match the planner footprints within 1 cm', () => {
  const materials = new Materials()
  const size = new Vector3()
  for (const model of models) {
    const { width, depth, height } = products[model]
    const group = furniture(materials, { model }, initialDesign.finishes.living)
    const bounds = new Box3().setFromObject(group, true)
    assert.ok(Math.abs(bounds.min.y) < .03, model + ' floor contact')
    // Leaf tips extend beyond the pot. Check the actual base used by the planner.
    if (model === 'fejka' || model === 'monstera') {
      assert.ok(Math.abs(bounds.max.y * 100 - height) < 2, model + ' height')
      bounds.makeEmpty()
      group.traverse(mesh => {
        if (!mesh.isMesh) return
        const base = new Box3().setFromObject(mesh, true)
        if (base.max.y < .22) bounds.union(base)
      })
    }
    bounds.getSize(size).multiplyScalar(100)
    assert.ok(Math.abs(size.x - width) <= 1, model + ' width ' + size.x)
    assert.ok(Math.abs(size.z - depth) <= 1, model + ' depth ' + size.z)
    disposeGeometry(group)
  }
  materials.dispose()
})

test('KOMMA and BESTÅ door version match all three listed dimensions to 1 mm', () => {
  const materials = new Materials()
  for (const [model, width, depth, height] of [['komma', 200, 112, 86], ['bestaDoors', 180, 42, 38]]) {
    const group = furniture(materials, { model }, initialDesign.finishes.living)
    const box = new Box3().setFromObject(group, true)
    const size = box.getSize(new Vector3()).multiplyScalar(100)
    assert.ok(Math.abs(size.x - width) < .1, model + ' width')
    assert.ok(Math.abs(size.z - depth) < .1, model + ' depth')
    assert.ok(Math.abs(size.y - height) < .1, model + ' height')
    assert.ok(Math.abs(box.min.y) < .001, model + ' feet')
    disposeGeometry(group)
  }
  materials.dispose()
})

test('custom shapes have centered, floor-level geometry at entered dimensions', () => {
  const materials = new Materials()
  for (const type of shapes) {
    const custom = { type, width: 143.5, depth: 83, height: type === 'Rug' ? 1.3 : 72 }
    const group = furniture(materials, { model: 'custom', custom }, initialDesign.finishes.bedroom)
    const box = new Box3().setFromObject(group, true)
    assert.ok(Math.abs(box.min.y) < 1e-5, type + ' feet')
    assert.ok(Math.abs(box.max.y * 100 - custom.height) < .01, type + ' height')
    assert.ok(Math.abs(box.max.x * 200 - custom.width) < .01, type + ' width')
    assert.ok(Math.abs(box.max.z * 200 - custom.depth) < .01, type + ' depth')
    assert.ok(Math.abs(box.max.z + box.min.z) < 1e-5 && Math.abs(box.max.x + box.min.x) < 1e-5)
    disposeGeometry(group)
  }
  materials.dispose()
})

test('Lazaro uses its own 20-unit repeat with 122 mm boards at both installation angles', () => {
  accessSync(new URL('../src/resources/materials/lazaro.webp', import.meta.url))
  const materials = new Materials()
  for (const direction of [0, 90]) {
    const design = applyFinish(emptyDesign, 'all', { floor: 'lazaro', direction })
    const group = flooring(materials, design.finishes)
    for (const mesh of group.children) {
      const { uv, position } = mesh.geometry.attributes
      const length = Math.hypot(position.getX(1) - position.getX(0), position.getZ(1) - position.getZ(0))
      const uvLength = Math.hypot(uv.getX(1) - uv.getX(0), uv.getY(1) - uv.getY(0))
      assert.ok(Math.abs(length / uvLength / 20 - .122) < 1e-5)
    }
    disposeGeometry(group)
  }
  materials.dispose()
})

test('two colors on opposite sides of the same partition are both rendered', () => {
  const materials = new Materials()
  const living = applyFinish(emptyDesign, 'living', { walls: { right: '#142873' } })
  const design = applyFinish(living, 'bath', { walls: { left: '#dc3640' } })
  const { group } = architecture(materials, design)
  const colors = new Set()
  group.traverse(mesh => { if (mesh.isMesh) colors.add(mesh.material.color.getHexString()) })
  assert.ok(colors.has('142873'))
  assert.ok(colors.has('dc3640'))
  disposeGeometry(group)
  materials.dispose()
})
