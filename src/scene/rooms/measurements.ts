import { roomArea, roomIds, rooms, type Scope } from '../../data/apartment.ts'
import { t } from '../../i18n.ts'
import type { Clearance } from '../../data/placement.ts'
import type { View } from '../camera/View.ts'

// Positions and lengths are in plan coordinates. A vertical line runs up the drawing.
type Dimension = [x: number, z: number, length: number, vertical?: boolean]
const dimensions: Record<Scope, Dimension[]> = {
  all: [
    [-1.78, -.58, 1.4], [-2.11, 5.76, 5.58, true], [0, -.58, 5.34],
    [0, 6.29, 5.03], [6.09, 6.29, 2.41], [8.6, 6.29, 3.1], [12.41, 5.65, 4.3, true],
  ],
  balcony: [[-1.78, -.08, 1.4], [-2.05, 5.76, 5.58, true]],
  living: [[0, -.46, 5.34], [-.2, 5.65, 5.65, true], [0, 6.1, 5.03]],
  hall: [[3.6, -.35, 1.74], [5.34, 1.06, 3.16], [8.55, 2.56, 1.21, true]],
  bath: [[6.09, 2.5, 2.41], [8.65, 5.65, 2.99, true], [6.44, 5.87, 2.06]],
  bedroom: [[8.6, 1.07, 3.1], [12.04, 5.65, 4.3, true]],
}

export const doorSwings = [
  'M465 0v95a95 95 0 0 1-95-95M683 256V172a84 84 0 0 1 84 84M860 149h84a84 84 0 0 1-84 84',
  'M0 66h84a84 84 0 0 1-84 84M0 264h84a84 84 0 0 0-84-84M0 378h83a83 83 0 0 1-83 83',
  'M1170 201h-83a83 83 0 0 0 83 83M1170 399h-83a83 83 0 0 1 83-83',
].join(' ')

const font = '"Inter Variable", sans-serif'

function drawGaps(ctx: CanvasRenderingContext2D, view: View, gaps: Clearance[]) {
  const size = view.width < 720 ? 10 : 12
  const ink = '#164e3d'
  ctx.font = '590 ' + size + 'px ' + font
  for (const { x, z, dx, dz, gap } of gaps) {
    const start = view.screenPoint(x, z)
    const end = view.screenPoint(x + dx * gap, z + dz * gap)
    const label = Math.round(gap * 100 + 1e-6) + ' cm'
    const w = Math.ceil(ctx.measureText(label).width) + 12
    const distance = Math.max(gap / 2, (w / 2 + 5) / view.scale)
    const mid = view.screenPoint(x + dx * distance, z + dz * distance)
    ctx.save()
    ctx.strokeStyle = ink
    ctx.fillStyle = ink
    ctx.lineWidth = 1.6
    ctx.setLineDash([5, 3])
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(end.x, end.y, 2.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.roundRect(mid.x - w / 2, mid.y - size, w, size * 2, 6)
    ctx.fill()
    ctx.fillStyle = 'white'
    ctx.fillText(label, mid.x, mid.y + .5)
    ctx.restore()
  }
}

// One overlay for the interactive plan and PNGs. Keep type upright on phones
// and the same size as the view zooms in.
export function drawMeasurements(canvas: HTMLCanvasElement, view: View, gaps?: Clearance[]) {
  const { room, scale, width, height } = view
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
  ctx.clearRect(0, 0, width, height)
  const origin = view.screenPoint(0, 0)
  ctx.save()
  ctx.translate(origin.x, origin.y)
  ctx.rotate(view.yaw)
  ctx.scale(scale / 100, scale / 100)
  ctx.strokeStyle = '#455349cf'
  ctx.lineWidth = Math.max(100 / scale, 1.5)
  ctx.stroke(new Path2D(doorSwings))
  ctx.restore()

  const small = width < 720
  const size = small ? 10 : 13
  ctx.font = '550 ' + size + 'px ' + font
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (gaps) return drawGaps(ctx, view, gaps)
  ctx.strokeStyle = ctx.fillStyle = '#344a40'
  ctx.lineWidth = 1
  for (const [x, z, length, vertical] of dimensions[room]) {
    const center = view.screenPoint(x + (vertical ? 0 : length / 2), z - (vertical ? length / 2 : 0))
    const half = length * scale / 2
    const text = length.toFixed(2) + ' m'
    const gap = ctx.measureText(text).width / 2 + 5
    if (half < gap) continue
    ctx.save()
    ctx.translate(center.x, center.y)
    if (Boolean(vertical) !== (view.yaw !== 0)) ctx.rotate(-Math.PI / 2)
    ctx.beginPath()
    for (const side of [-1, 1]) {
      ctx.moveTo(side * gap, 0)
      ctx.lineTo(side * (half + 3), 0)
      ctx.moveTo(side * half, -5)
      ctx.lineTo(side * half, 5)
    }
    if (room !== 'all') {
      ctx.shadowBlur = 3
      ctx.shadowColor = '#fff'
      ctx.strokeStyle = '#ffffffce'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.lineWidth = 1
      ctx.strokeStyle = '#344a40'
      ctx.stroke()
      ctx.fillStyle = '#fffef9f0'
      ctx.beginPath()
      ctx.roundRect(-gap, -size, gap * 2, size * 2, 6)
      ctx.fill()
      ctx.fillStyle = '#344a40'
    } else ctx.stroke()
    ctx.fillText(text, 0, .6)
    ctx.restore()
  }

  if (scale < 25) return
  const labelSize = small ? 10 : width < 1190 ? 12 : 14
  for (const id of roomIds) {
    if (room !== 'all' && id !== room) continue
    const { x, y } = view.screenPoint(...rooms[id].label)
    const name = t(small && id === 'living' ? 'Living + kitchen' : rooms[id].name)
    const area = roomArea(id).toFixed(1) + ' m²'
    ctx.font = '630 ' + labelSize + 'px ' + font
    const w = Math.ceil(ctx.measureText(name).width) + labelSize * 1.5
    const h = labelSize * 3.5
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, labelSize * .7)
    ctx.fillStyle = id === room ? '#164e3d' : '#fffef9ef'
    ctx.shadowColor = '#30281725'
    ctx.shadowBlur = 6
    ctx.shadowOffsetY = 2
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.fillStyle = id === room ? 'white' : '#35423a'
    ctx.fillText(name, 0, -labelSize * .51)
    ctx.font = '480 ' + labelSize * .9 + 'px ' + font
    ctx.fillText(area, 0, labelSize * .66)
    ctx.restore()
  }
}
