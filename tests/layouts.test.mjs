import test from 'node:test'
import assert from 'node:assert/strict'
import { fixtureIds, fixtureRect, roomArea, roomIds } from '../src/data/apartment.ts'
import { estimateFloor, floorOrders, lineTotal, packDefaults, setPrice, shoppingCSV, shoppingList } from '../src/data/budget.ts'
import { models, products } from '../src/data/catalog.ts'
import { applyFinish, emptyDesign, historyReducer, initialDesign, parseDesign } from '../src/data/design.ts'
import { looks, paintSurfaces, wallColor } from '../src/data/finishes.ts'
import { findSpace, placementIssue, positionFromWall, snapPlacement, wallDistance } from '../src/data/placement.ts'

const desk = {
  id: 'mine', model: 'custom', x: 2, z: 2, angle: 0, price: 250.5,
  custom: { name: 'Desk', brand: 'Atelier', type: 'Table', width: 120, depth: 60, height: 75, url: 'https://example.com/desk' },
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, 'Expected ' + b + ', got ' + a)
const roundTrip = data => parseDesign(JSON.stringify(data))

test('empty setup frees each removable fixture footprint and undo restores the entire draft', () => {
  const state = historyReducer({ past: [], design: initialDesign, future: [] }, emptyDesign)
  assert.deepEqual(roundTrip(state.design).fixtures, [])
  assert.equal(state.design.items.length, 0)
  assert.equal(historyReducer(state, 'undo').design, initialDesign)
  for (const id of fixtureIds) {
    const rect = fixtureRect(id)
    if (!rect) continue
    const [l, t, r, b] = rect
    const item = { ...desk, x: (l + r) / 2, z: (t + b) / 2, custom: { ...desk.custom, width: 15, depth: 15 } }
    assert.equal(placementIssue(item, [], []), null, id)
    assert.ok(placementIssue(item, [], [id]), id)
    assert.throws(() => roundTrip({ ...emptyDesign, items: [item], fixtures: [id] }), /placement/)
  }
})

test('old saves keep their fixtures and empty saves remain empty', () => {
  const { items, finishes } = initialDesign
  assert.deepEqual(roundTrip({ items, finishes }), initialDesign)
  assert.deepEqual(roundTrip(emptyDesign), emptyDesign)
})

test('painting one or several faces preserves other rooms and room-wide paint clears those overrides', () => {
  for (const id of roomIds) {
    const walls = Object.fromEntries(paintSurfaces[id].map(({ side }, i) => [side, '#22334' + i]))
    const painted = applyFinish(initialDesign, id, { walls })
    const saved = roundTrip(painted)
    assert.deepEqual(saved.finishes[id].walls, walls)
    assert.equal(wallColor(saved.finishes[id], paintSurfaces[id][0].side), '#223340')
    for (const other of roomIds.filter(room => room !== id)) assert.equal(painted.finishes[other], initialDesign.finishes[other])
    const patch = Object.freeze({ wall: '#112233' })
    assert.equal(applyFinish(painted, id, patch).finishes[id].walls, undefined)
    assert.equal(applyFinish(painted, 'all', looks[2]).finishes[id].walls, undefined)
    assert.deepEqual(applyFinish(painted, id, { floor: 'ash' }).finishes[id].walls, walls)
  }
})

test('magnet aligns walls, neighbors, rotated edges and fixtures only within reach', () => {
  const wall = snapPlacement({ ...desk, z: .27 }, [], [])
  near(wall.item.z, .3)
  near(wall.z.edge, 0)
  const rounded = { ...desk, model: 'lack', custom: undefined, z: .35 }
  near(snapPlacement(rounded, [], [], { x: 2, z: .328 }).item.z, .275)
  near(snapPlacement(rounded, [], [], { x: 2, z: .344 }).item.z, .35)
  const far = { ...desk, z: .37 }
  assert.equal(snapPlacement(far, [], []).item, far)
  const second = { ...desk, id: 'second', x: 3.17, z: 2.04 }
  const neighbor = snapPlacement(second, [desk], [])
  near(neighbor.item.x, 3.2)
  near(neighbor.x.edge, 2.6)
  near(neighbor.item.z, 2)
  assert.ok(neighbor.z.end > neighbor.z.start)
  assert.equal(placementIssue(neighbor.item, [desk], []), null)
  const turned = snapPlacement({ ...desk, angle: 90, x: 8.93, z: 4 }, [], [])
  near(turned.item.x, 8.9)
  const atKitchen = { ...desk, x: 4, z: 4.77 }
  near(snapPlacement(atKitchen, [], ['hob']).item.z, 4.73)
  assert.equal(snapPlacement(atKitchen, [], []).item, atKitchen)
})

test('wall offsets use structural edges and rotated corners including the notched bathroom', () => {
  for (const angle of [0, 30, 45, 90, 215]) {
    const start = { ...desk, angle }
    const offset = positionFromWall(start, 'Left', 95.25)
    near(wallDistance(offset, 'Left'), .9525)
    near(wallDistance(positionFromWall(offset, 'Top', 10), 'Top'), .1)
    near(wallDistance(positionFromWall(offset, 'Bottom', 20), 'Bottom'), .2)
  }
  const small = { ...desk, x: 6.26, z: 4, custom: { ...desk.custom, width: 25, depth: 25 } }
  near(wallDistance(small, 'Bottom'), 5.05 - 4.125)
  near(wallDistance({ ...small, x: 7 }, 'Bottom'), 5.65 - 4.125)
  near(wallDistance({ ...small, x: 7 }, 'Right'), 8.5 - 7.125)
  near(wallDistance({ ...small, x: -1 }, 'Right'), 1 - .38 - .125)
  const circle = { id: 'lamp', model: 'arstid', angle: 37, x: 6.35, z: 4 }
  near(wallDistance(circle, 'Bottom'), 5.05 - 4.18)
})

test('changing angle and clearance together corrects temporary overlap with the envelope and a shared wall', () => {
  const table = { id: 'table', model: 'lack', x: 2.94, z: .32, angle: 270 }
  near(positionFromWall(table, 'Top', 25.8).z, .708)
  const bedroom = { ...table, x: 8.95, z: 3.2, angle: 0 }
  near(positionFromWall(bedroom, 'Left', 23).x, 8.6 + .45 + .23)
  near(wallDistance(positionFromWall(bedroom, 'Left', 23), 'Left'), .23)
})

test('KOMMA, door-front BESTÅ and two other beds fit their corresponding starting positions', () => {
  for (const [before, model] of [['kivik', 'komma'], ['besta', 'bestaDoors'], ['tarnkullen', 'tarva'], ['tarnkullen', 'slattum']]) {
    const original = initialDesign.items.find(i => i.model === before)
    assert.equal(placementIssue({ ...original, model }, initialDesign.items, fixtureIds), null, model)
  }
  const bench = initialDesign.items.find(i => i.model === 'besta')
  assert.ok(placementIssue({ ...bench, model: 'komma' }, initialDesign.items))
})

test('custom furniture keeps its dimensions, price, URL and color when duplicated or restored', () => {
  const original = { ...desk, color: '#113355' }
  const next = findSpace([original], 'custom', 'living', original, [])
  const design = { ...emptyDesign, items: [original, { ...next, id: 'second' }] }
  assert.deepEqual(roundTrip(design), design)
  assert.equal(placementIssue(next, [original], []), null)
  assert.equal(next.price, 250.50)
  assert.equal(next.custom, desk.custom)
  assert.equal(placementIssue({ ...desk, id: 'rug', custom: { ...desk.custom, type: 'Rug', height: 1 } }, [desk], []), null)
})

test('multi-brand line items use editable exact PLN amounts, count zero as owned, and separate missing prices', () => {
  for (const model of models) assert.ok(products[model].price > 0, model)
  const items = [desk, { ...desk, id: 'second', x: 4 },
    { id: 'sofa', model: 'komma', x: 2.06, z: .6, angle: 0 },
    { id: 'table', model: 'lack', x: 1.8, z: 3.6, angle: 0 }]
  const design = { ...initialDesign, items, fixtures: ['fridge'] }
  const list = shoppingList(design)
  assert.equal(list.furniture.length, 3)
  assert.equal(list.furniture[0].quantity, 2)
  assert.equal(lineTotal(list.furniture[0]), 501)
  assert.equal(list.furniture[1].brand, 'PUSZMAN')
  assert.equal(list.total, 3890.99)
  assert.equal(list.missing, 4)
  const owned = setPrice(design, list.furniture[0], 0)
  assert.equal(shoppingList(owned).total, 3389.99)
  const updated = setPrice(owned, list.fittings[0], 1000.19)
  assert.equal(shoppingList(updated).total, 4390.18)
  assert.equal(shoppingList(updated).missing, 3)
  const onePriced = { ...design, items: [{ ...desk, price: 0 }, ...items.slice(1)] }
  assert.equal(shoppingList(onePriced).furniture.length, 4)
  assert.equal(shoppingList(setPrice(owned, list.furniture[0])).missing, 5)
  assert.deepEqual(roundTrip(updated), updated)
})

test('floor orders combine rooms before rounding, count the correct Lazaro planks and use whole packages', () => {
  const pack = packDefaults('lazaro')
  assert.deepEqual(pack, { coverage: 1.48, pieces: 20, waste: 12, price: 160.7 })
  const exact = estimateFloor(14.8, { ...pack, waste: 0 })
  assert.equal(exact.packs, 10)
  assert.equal(exact.pieces, 200)
  const design = applyFinish(emptyDesign, 'all', { floor: 'lazaro' })
  const [order] = floorOrders(design)
  assert.equal(floorOrders(design).length, 1)
  near(order.area, roomIds.reduce((n, id) => n + roomArea(id), 0))
  near(order.needed, order.area * 1.12)
  assert.equal(order.packs, 49)
  assert.equal(order.pieces, 963)
  near(order.spare, order.order - order.area)
  assert.ok(order.packs < roomIds.reduce((n, id) => n + floorOrders(design, id)[0].packs, 0))
  assert.equal(shoppingList(design).total, 7874.30)
  const changed = setPrice(design, shoppingList(design).flooring[0], 100)
  assert.equal(shoppingList(changed).total, 4900)
  assert.deepEqual(roundTrip(changed), changed)
})

test('CSV preserves product links and Polish decimals, escapes names and distinguishes an empty price from zero', () => {
  const item = { ...desk, custom: { ...desk.custom, name: '=2+2;"Oak"' } }
  const csv = shoppingCSV({ ...emptyDesign, items: [item] })
  assert.ok(csv.includes('https://example.com/desk'))
  assert.ok(csv.includes(`'=2+2;""Oak""`))
  assert.ok(csv.includes('250,5'))
  assert.ok(csv.includes('Subtotal'))
  assert.ok(csv.includes('3 unpriced lines'))
})

test('imports reject invalid wall faces, fixture prices, custom measurements, links, pack data and duplicate fixtures', () => {
  const bad = patch => assert.throws(() => roundTrip({ ...emptyDesign, ...patch }))
  for (const price of [-1, '12', null]) {
    bad({ items: [{ ...desk, price }] })
    bad({ fixturePrices: { tub: price } })
  }
  for (const changes of [{ url: 'javascript:alert(1)' }, { height: 266 }, { width: 0 }, { name: '' }, { type: 'Unknown' }]) {
    bad({ items: [{ ...desk, custom: { ...desk.custom, ...changes } }] })
  }
  bad({ fixtures: ['tub', 'tub'] })
  bad({ packs: { oak: { coverage: 0, pieces: 1, waste: 0 } } })
  bad({ finishes: { ...emptyDesign.finishes, bedroom: { ...emptyDesign.finishes.bedroom, walls: { entry: '#ffffff' } } } })
})
