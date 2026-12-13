import test from 'node:test'
import assert from 'node:assert/strict'
import { View } from '../src/scene/camera/View.ts'
import { bounds, roomIds, rooms } from '../src/data/apartment.ts'

test('the entire plan fits desktop and portrait screens with measurements on', () => {
  for (const [width, height] of [[1440, 900], [1280, 720], [768, 1024], [390, 844], [320, 614]]) {
    const view = new View()
    view.mode = 'plan'
    view.dimensions = true
    view.resize(width, height)
    view.reset()
    view.project()
    for (const x of [bounds[0] - .35, bounds[2] + .35]) {
      for (const z of [bounds[1] - .35, bounds[3] + .35]) {
        const point = view.screenPoint(x, z)
        assert.ok(point.x > 0 && point.x < width)
        assert.ok(point.y > (width < 720 ? 112 : 70))
        assert.ok(point.y < height - (width < 720 ? 160 : 120))
      }
    }
  }
})

test('individual room labels stay in the visible area when focused', () => {
  const view = new View()
  view.mode = 'plan'
  view.dimensions = true
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    view.resize(w, h)
    for (const room of roomIds) {
      view.room = room
      view.reset()
      view.project()
      const { x, y } = view.screenPoint(...rooms[room].label)
      assert.ok(Math.abs(x - w / 2) < w * .35, room)
      assert.ok(Math.abs(y - h / 2) < h * .35, room)
    }
  }
})

test('panning follows the pointer after orbiting and resizing preserves the angle', () => {
  const view = new View()
  view.resize(1366, 768)
  view.reset()
  view.orbit(145, -30)
  view.project()
  const before = view.screenPoint(2, 1)
  view.pan(23, -15)
  view.project()
  const after = view.screenPoint(2, 1)
  assert.ok(Math.abs(after.x - before.x - 23) < 1e-6)
  assert.ok(Math.abs(after.y - before.y + 15) < 1e-6)
  const yaw = view.yaw
  view.resize(1018, 768)
  assert.equal(view.yaw, yaw)
})
