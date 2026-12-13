import test from 'node:test'
import assert from 'node:assert/strict'
import { accessSync } from 'node:fs'
import { Box3, Vector3 } from 'three'
import { productPhoto, products, models } from '../src/data/catalog.ts'
import { initialDesign } from '../src/data/design.ts'
import { disposeGeometry } from '../src/scene/geometry.ts'
import { Materials } from '../src/scene/materials.ts'
import { furniture } from '../src/scene/models/furniture.ts'

test('all product links and local thumbnails exist', () => {
  const links = new Set()
  for (const model of models) {
    const product = products[model]
    assert.ok(product.url.startsWith('https://www.ikea.com/pl/pl/p/'))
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
