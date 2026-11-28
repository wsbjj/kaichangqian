import * as v from 'valibot'

export const HALL_WIDTH = 100
export const HALL_DEPTH = 65
export const MAX_DEVICES = 12
export const HALL_LIMITS = {
  rows: [3, 12], side: [2, 6], center: [4, 10],
  x: [2, 98], y: [2, 63], direction: [-180, 180], range: [4, 90], spread: [20, 160],
} as const
const integer = ([min, max]: readonly [number, number]) => v.pipe(v.number(), v.integer(), v.minValue(min), v.maxValue(max))
const id = v.pipe(v.string(), v.nonEmpty(), v.maxLength(64))

const DeviceSchema = v.strictObject({
  id, kind: v.picklist(['sound', 'light']), name: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(24)),
  mount: v.optional(v.literal('ceiling')),
  x: integer(HALL_LIMITS.x), y: integer(HALL_LIMITS.y), direction: integer(HALL_LIMITS.direction),
  range: integer(HALL_LIMITS.range), spread: integer(HALL_LIMITS.spread),
  segments: v.optional(v.pipe(v.array(id), v.maxLength(24), v.check(items => new Set(items).size === items.length))),
})

const LandmarksSchema = v.strictObject({
  leftWindows: v.boolean(), rightWindows: v.boolean(), leftExit: v.boolean(), rightExit: v.boolean(), rearExit: v.boolean(),
})

export const HallSchema = v.strictObject({
  rows: integer(HALL_LIMITS.rows), side: integer(HALL_LIMITS.side), center: integer(HALL_LIMITS.center),
  landmarks: v.optional(LandmarksSchema),
  devices: v.pipe(v.array(DeviceSchema), v.maxLength(MAX_DEVICES), v.check(items => new Set(items.map(item => item.id)).size === items.length)),
})

export type Hall = v.InferOutput<typeof HallSchema>
export type Device = v.InferOutput<typeof DeviceSchema>
export type DeviceKind = Device['kind']
export type Landmarks = v.InferOutput<typeof LandmarksSchema>
export type Point = { x: number; y: number }
export type Seat = Point & { id: string; row: number; col: number; label: string; block: string }
export type Coverage = 'clear' | 'sound' | 'light' | 'both'
export type HallSelection = { programId: string; seatId: string }
export const COVERAGE_LABELS = { clear: '未标记', sound: '音响覆盖', light: '灯光覆盖', both: '声光重叠' } as const
export const DEVICE_LABELS = { sound: '音响', light: '灯光' } as const
export const EMPTY_LANDMARKS: Readonly<Landmarks> = { leftWindows: false, rightWindows: false, leftExit: false, rightExit: false, rearExit: false }
export function isCeilingLight(device: Device): boolean { return device.kind === 'light' && device.mount === 'ceiling' }

export const HALL_WINDOW_ROWS = [23.5, 34, 44.5, 55] as const
export function hallFacilities(hall: Hall) {
  const floor = hall.landmarks ?? EMPTY_LANDMARKS
  return {
    windows: [
      { enabled: floor.leftWindows, x: 1.25, name: '左侧窗户' },
      { enabled: floor.rightWindows, x: 97, name: '右侧窗户' },
    ].filter(item => item.enabled),
    exits: [
      { enabled: floor.leftExit, x: 7, label: '左出口', name: '左侧出口' },
      { enabled: floor.rearExit, x: 50, label: '后出口', name: '后场出口' },
      { enabled: floor.rightExit, x: 93, label: '右出口', name: '右侧出口' },
    ].filter(item => item.enabled),
    hasRearExit: floor.rearExit,
  }
}

export const emptyHall = (): Hall => ({ rows: 8, side: 4, center: 6, devices: [] })
export function newDevice(kind: DeviceKind, index: number, mount?: 'ceiling'): Device {
  const base = { id: crypto.randomUUID().slice(0, 8), kind, name: DEVICE_LABELS[kind] + ' ' + index, x: 50, y: 10, direction: 0, range: 39, spread: 60 }
  return kind === 'light' && mount === 'ceiling' ? { ...base, mount, name: '顶灯 ' + index, y: 34, range: 10 } : base
}

export function hasValidDeviceSegments(hall: Hall | undefined, segments: readonly { id: string }[]): boolean {
  const ids = new Set(segments.map(segment => segment.id))
  return !hall || hall.devices.every(device => !device.segments || device.segments.every(id => ids.has(id)))
}

export function devicesForProgram(hall: Hall, segment: string | null): Device[] {
  return hall.devices.filter(device => device.segments === undefined ||
    (segment === null ? device.segments.length > 0 : device.segments.includes(segment)))
}

export function hallSeats(hall: Hall): Seat[] {
  const columns = 2 * hall.side + hall.center
  const aisle = 5.1
  const stepX = (82 - 2 * aisle) / (columns - 1)
  const stepY = Math.min(6.1, 39 / (hall.rows - 1))
  const topY = 38 - (hall.rows - 1) * stepY / 2
  return Array.from({ length: hall.rows * columns }, (_, index) => {
    const row = Math.floor(index / columns)
    const col = index % columns
    const block = col < hall.side ? 0 : col < hall.side + hall.center ? 1 : 2
    const letter = String.fromCharCode(65 + row)
    const number = String(col + 1).padStart(2, '0')
    return { id: letter + number, row, col, label: letter + ' 排 ' + number + ' 座', block: ['左侧区', '中央区', '右侧区'][block], x: 9 + stepX * col + aisle * block, y: topY + stepY * row }
  })
}

export function covers(device: Device, point: Point): boolean {
  const dx = point.x - device.x
  const dy = point.y - device.y
  const distance = Math.hypot(dx, dy)
  if (distance > device.range + 1e-7) return false
  if (isCeilingLight(device) || distance < 1e-7) return true
  const bearing = Math.atan2(dx, dy) * 180 / Math.PI
  const deviation = (bearing - device.direction + 540) % 360 - 180
  return Math.abs(deviation) <= device.spread / 2 + 1e-7
}

export function sectorPath(device: Device): string {
  const edge = (angle: number) => {
    const radians = angle * Math.PI / 180
    return (device.x + Math.sin(radians) * device.range) + ' ' + (device.y + Math.cos(radians) * device.range)
  }
  return 'M ' + device.x + ' ' + device.y + ' L ' + edge(device.direction - device.spread / 2) +
    ' A ' + device.range + ' ' + device.range + ' 0 0 0 ' + edge(device.direction + device.spread / 2) + ' Z'
}

export function coverageType(devices: readonly Device[]): Coverage {
  const sound = devices.some(device => device.kind === 'sound')
  const light = devices.some(device => device.kind === 'light')
  return sound ? light ? 'both' : 'sound' : light ? 'light' : 'clear'
}
