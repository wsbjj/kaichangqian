import { sortedSegments, type Filter, type Segment } from './event'
import { covers, devicesForProgram, hallSeats, type DeviceKind, type Hall, type Seat } from './hall'

export type WatchChoice = 'watch' | 'skip' | 'pending'
export type ExposureItem = { segment: Segment; concerns: Filter[]; devices: string[] }
export type SeatAdvice = { seat: Seat; items: ExposureItem[]; score: number }

const DEVICE_KIND: Record<Filter, DeviceKind> = { sound: 'sound', flash: 'light' }

export function skippedIds(choices: Record<string, WatchChoice> | undefined): Set<string> {
  const ids = new Set<string>()
  for (const [id, choice] of Object.entries(choices ?? {})) if (choice === 'skip') ids.add(id)
  return ids
}

export function seatExposureItems(hall: Hall, segments: readonly Segment[], concerns: readonly Filter[], seat: Seat, exclude: ReadonlySet<string>): ExposureItem[] {
  const items: ExposureItem[] = []
  for (const segment of sortedSegments(segments)) {
    if (exclude.has(segment.id)) continue
    const matched = concerns.filter(concern => segment[concern] !== 'no')
    if (!matched.length) continue
    const devices: string[] = []
    for (const concern of matched) {
      for (const device of devicesForProgram(hall, segment.id)) {
        if (device.kind === DEVICE_KIND[concern] && covers(device, seat)) devices.push(device.name)
      }
    }
    if (devices.length) items.push({ segment, concerns: matched, devices })
  }
  return items
}

export function recommendSeats(hall: Hall, segments: readonly Segment[], concerns: readonly Filter[], exclude: ReadonlySet<string> = new Set()): SeatAdvice[] {
  if (!concerns.length) return []
  const seats = hallSeats(hall)
  const centerX = seats.reduce((sum, seat) => sum + seat.x, 0) / seats.length
  const centerY = seats.reduce((sum, seat) => sum + seat.y, 0) / seats.length
  const weight = (segment: Segment, concern: Filter) => (segment[concern] === 'yes' ? 1 : 0.5)
  return seats.map(seat => {
    const items = seatExposureItems(hall, segments, concerns, seat, exclude)
    const score = items.reduce((sum, item) => sum + item.concerns.reduce((total, concern) => total + weight(item.segment, concern), 0), 0)
    return { seat, items, score }
  }).sort((a, b) =>
    a.score - b.score ||
    Math.hypot(a.seat.x - centerX, a.seat.y - centerY) - Math.hypot(b.seat.x - centerX, b.seat.y - centerY) ||
    a.seat.id.localeCompare(b.seat.id))
}
