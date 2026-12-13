import test from 'node:test'
import assert from 'node:assert/strict'
import { interiorArea, roomArea, roomAt, roomBounds } from '../src/data/apartment.ts'
import { initialItems, models } from '../src/data/catalog.ts'
import { applyFinish, historyReducer, initialDesign, parseDesign } from '../src/data/design.ts'
import { looks } from '../src/data/finishes.ts'
import { clearanceGuides, findSpace, placementIssue } from '../src/data/placement.ts'

test('plan preserves the stepped footprint, partition gaps and utility shaft', () => {
  assert.deepEqual(roomBounds('bedroom'), [8.6, 1.35, 11.7, 5.65])
  assert.deepEqual(roomBounds('bath'), [6.09, 2.66, 8.5, 5.65])
  assert.equal(roomArea('bedroom'), 13.33)
  assert.equal(interiorArea.toFixed(2), '55.75')
  assert.equal(roomAt(-1, 3), 'balcony')
  assert.equal(roomAt(4.1, .5), 'hall')
  assert.equal(roomAt(7.5, 1.15), undefined)
  assert.equal(roomAt(7.5, 1.4), 'hall')
  assert.equal(roomAt(7.5, 2.61), undefined)
  assert.equal(roomAt(7.5, 3.5), 'bath')
  assert.equal(roomAt(5.02, 5.2), 'living')
  assert.equal(roomAt(5.1, 5.2), undefined)
})

test('all starting placements fit and survive a save and reload', () => {
  for (const item of initialItems) {
    assert.ok(roomAt(item.x, item.z), item.id)
    assert.equal(placementIssue(item, initialItems), null, item.id)
  }
  assert.deepEqual(parseDesign(JSON.stringify(initialDesign)), initialDesign)
})

test('each catalog item can be placed in an empty apartment, respecting room scope', () => {
  for (const model of models) {
    const item = findSpace([], model, 'all')
    assert.ok(item, model)
    assert.equal(placementIssue(item, []), null)
  }
  assert.equal(findSpace([], 'tarnkullen', 'balcony'), undefined)
  const chair = findSpace(initialItems, 'tarnoChair', 'balcony')
  assert.equal(roomAt(chair.x, chair.z), 'balcony')
  assert.equal(placementIssue(chair, initialItems), null)
})

test('rotation changes usable space and exact edge contact is allowed', () => {
  const sofa = { id: 'a', model: 'kivik', x: 2, z: .475, angle: 0 }
  assert.equal(placementIssue(sofa, []), null)
  assert.equal(placementIssue({ ...sofa, angle: 15 }, []), 'Outside the usable floor')
  const table = { id: 'b', model: 'lack', x: 2, z: 1.225, angle: 0 }
  assert.equal(placementIssue(table, [sofa]), null)
  assert.equal(placementIssue({ ...table, angle: 90 }, [sofa]), 'Overlaps KIVIK')
  const rug = { id: 'floor', model: 'lohals', x: 2, z: 1, angle: 0 }
  assert.equal(placementIssue(rug, [table, sofa]), null)
  assert.equal(placementIssue({ ...rug, id: 'new' }, [rug]), 'Overlaps LOHALS')
})

test('round bases clear the corners of rectangular furniture', () => {
  const table = { id: 'a', model: 'lack', x: 2, z: 2, angle: 0 }
  const lamp = { id: 'b', model: 'arstid', x: 2.6, z: 2.425, angle: 0 }
  assert.equal(placementIssue(lamp, [table]), null)
  assert.equal(placementIssue(table, [lamp]), null)
  assert.equal(placementIssue({ ...lamp, x: 2.53 }, [table]), 'Overlaps LACK')
})

test('doorways, fixtures, radiator and balcony edge stay clear', () => {
  const lamp = { id: 'a', model: 'arstid', angle: 0 }
  assert.equal(placementIssue({ ...lamp, x: 4, z: .6 }, []), 'Keep the doorway clear')
  assert.equal(placementIssue({ ...lamp, x: 7.3, z: 2.2 }, []), 'Keep the doorway clear')
  for (const [x, z] of [[4, 5.4], [6.3, 5], [.2, 3.1], [-1.7, 2]]) {
    assert.equal(placementIssue({ ...lamp, x, z }, []), 'Outside the usable floor')
  }
})

test('guides stop at fixtures and neighboring furniture in the item’s own axes', () => {
  const table = { id: 'a', model: 'lack', x: 2, z: 2, angle: 90 }
  const lamp = { id: 'b', model: 'arstid', x: 2, z: 1, angle: 0 }
  const guides = clearanceGuides(table, [table, lamp])
  assert.deepEqual(guides.map(g => +g.gap.toFixed(3)), [.37, 3.2, 6.225, 1.725])
  const chair = initialItems.find(i => i.model === 'lisabo')
  const gap = clearanceGuides(chair, initialItems)[2]
  // The chair faces diagonally into the round dining table.
  assert.ok(Math.abs(gap.gap - (Math.hypot(.57, .57) - .255 - .515)) < 1e-6)
  const balcony = initialItems.find(i => i.model === 'tarno')
  assert.deepEqual(clearanceGuides(balcony, initialItems).map(g => +g.gap.toFixed(3)), [.455, .395, .12, .12])
})

test('applying a look respects room boundaries and keeps placed items', () => {
  const changed = applyFinish(initialDesign, 'bedroom', { floor: 'smoked', direction: 90 })
  assert.equal(changed.finishes.bedroom.direction, 90)
  assert.equal(changed.finishes.living, initialDesign.finishes.living)
  assert.equal(initialDesign.finishes.bedroom.direction, 0)
  const restyled = applyFinish(changed, 'all', looks[4])
  assert.equal(restyled.items, initialItems)
  assert.equal(restyled.finishes.living.floor, 'walnut')
  assert.equal(restyled.finishes.bath.floor, 'terrazzo')
  assert.equal(restyled.finishes.balcony.floor, 'limestone')
})

test('history allows undo, redo and a new branch after undo', () => {
  const start = { past: [], design: initialDesign, future: [] }
  assert.equal(historyReducer(start, applyFinish(initialDesign, 'all', looks[0])), start)
  const edited = historyReducer(start, { ...initialDesign, items: [] })
  const undo = historyReducer(edited, 'undo')
  assert.equal(undo.design, initialDesign)
  assert.deepEqual(historyReducer(undo, 'redo'), edited)
  const branch = historyReducer(undo, applyFinish(undo.design, 'bath', { floor: 'slate' }))
  assert.equal(historyReducer(branch, 'redo'), branch)
  assert.equal(historyReducer(branch, 'undo').design, initialDesign)
})

test('imports reject invalid products, geometry, IDs and finishes', () => {
  for (const patch of [{ model: 'unknown' }, { model: ['kivik'] }, { angle: 1e99 },
    { x: '2' }, { x: 8.55 }, { id: initialItems[1].id }, { color: ['#ff0000'] }]) {
    const design = structuredClone(initialDesign)
    Object.assign(design.items[0], patch)
    assert.throws(() => parseDesign(JSON.stringify(design)), /Invalid furniture/)
  }
  for (const patch of [{ floor: 'constructor' }, { direction: 45 }, { wall: '#xx' }]) {
    const design = structuredClone(initialDesign)
    Object.assign(design.finishes.hall, patch)
    assert.throws(() => parseDesign(JSON.stringify(design)), /Invalid room finishes/)
  }
})
