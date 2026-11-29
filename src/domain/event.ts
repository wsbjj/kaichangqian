import * as v from 'valibot'
import { HallSchema, hasValidDeviceSegments } from './hall'

export const MAX_SEGMENTS = 24
export const LIMITS = { name: 72, location: 96, source: 96, segment: 52, note: 180, visit: 100, cue: 52, id: 64 } as const
export const STATES = ['yes', 'no', 'unknown'] as const
export type Status = typeof STATES[number]
export type Filter = 'sound' | 'flash'

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const required = (max: number, label: string) => v.pipe(v.string(), v.trim(), v.nonEmpty('请填写' + label + '。'), v.maxLength(max, label + '过长。'))
const optionalText = (max: number) => v.pipe(v.string(), v.trim(), v.maxLength(max, '内容过长。'))
const state = v.optional(v.picklist(STATES, '请选择有、无或未确认。'), 'unknown')
const time = v.pipe(v.string(), v.regex(timePattern, '请填写有效的时间。'))
const VisitSchema = v.strictObject({
  doors: v.optional(v.pipe(v.string(), v.check(value => !value || timePattern.test(value), '请填写有效的入场时间。'))),
  arrival: v.optional(optionalText(LIMITS.visit)), facilities: v.optional(optionalText(LIMITS.visit)), help: v.optional(optionalText(LIMITS.visit)),
})

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const parsed = new Date(value + 'T00:00:00Z')
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value
}

const checkedAt = v.pipe(v.string(), v.check(s => {
  if (!s) return true
  const [date, clock, extra] = s.split('T')
  return extra === undefined && isCalendarDate(date) && timePattern.test(clock ?? '')
}, '请填写有效的核实日期和时间。'))

export const SegmentSchema = v.pipe(v.strictObject({
  id: required(LIMITS.id, '节目编号'), title: required(LIMITS.segment, '节目名称'),
  start: time, end: time, sound: state, flash: state, reentry: state,
  note: optionalText(LIMITS.note), reentryNote: optionalText(LIMITS.note), cue: v.optional(optionalText(LIMITS.cue)),
}), v.forward(v.partialCheck([['start'], ['end']], ({ start, end }) => end > start, '结束时间须晚于开始时间（首版仅支持单日活动）。'), ['end']))

export const EventSchema = v.pipe(v.strictObject({
  title: required(LIMITS.name, '活动名称'), date: v.pipe(v.string(), v.check(isCalendarDate, '请填写有效的活动日期。')),
  venue: optionalText(LIMITS.location), quietArea: optionalText(LIMITS.note), source: optionalText(LIMITS.source), checkedAt,
  isDemo: v.boolean(), segments: v.pipe(v.array(SegmentSchema), v.minLength(1, '至少添加一段节目。'), v.maxLength(MAX_SEGMENTS, '节目最多 24 段。')),
  hall: v.optional(HallSchema), visit: v.optional(VisitSchema),
}), v.forward(v.partialCheck([['segments']], ({ segments }) => new Set(segments.map(s => s.id)).size === segments.length, '节目编号不能重复。'), ['segments']),
v.forward(v.check(({ hall, segments }) => hasValidDeviceSegments(hall, segments), '设备关联的节目不存在。'), ['hall']))

// A saved draft can be incomplete. It still must have known fields and bounded values.
const DraftSegmentSchema = v.strictObject({
  id: required(LIMITS.id, '节目编号'), title: v.pipe(v.string(), v.maxLength(LIMITS.segment)),
  start: v.pipe(v.string(), v.regex(/^$|^(?:[01]\d|2[0-3]):[0-5]\d$/)),
  end: v.pipe(v.string(), v.regex(/^$|^(?:[01]\d|2[0-3]):[0-5]\d$/)),
  sound: state, flash: state, reentry: state,
  note: v.pipe(v.string(), v.maxLength(LIMITS.note)), reentryNote: v.pipe(v.string(), v.maxLength(LIMITS.note)), cue: v.optional(optionalText(LIMITS.cue)),
})
export const DraftEventSchema = v.pipe(v.strictObject({
  title: v.pipe(v.string(), v.maxLength(LIMITS.name)), date: v.pipe(v.string(), v.check(s => !s || isCalendarDate(s))),
  venue: v.pipe(v.string(), v.maxLength(LIMITS.location)), quietArea: v.pipe(v.string(), v.maxLength(LIMITS.note)),
  source: v.pipe(v.string(), v.maxLength(LIMITS.source)), checkedAt, isDemo: v.boolean(),
  segments: v.pipe(v.array(DraftSegmentSchema), v.maxLength(MAX_SEGMENTS)), hall: v.optional(HallSchema), visit: v.optional(VisitSchema),
}), v.check(({ hall, segments }) => new Set(segments.map(s => s.id)).size === segments.length && hasValidDeviceSegments(hall, segments)))

export type Segment = v.InferOutput<typeof SegmentSchema>
export type EventCard = v.InferOutput<typeof EventSchema>
export type FieldErrors = Record<string, string>

export function validateEvent(input: unknown) {
  const result = v.safeParse(EventSchema, input)
  if (result.success) return { ok: true as const, value: result.output }
  const errors: FieldErrors = Object.create(null)
  for (const issue of result.issues) {
    const path = issue.path?.map(part => part.key).join('.') || 'form'
    errors[path] ??= issue.message
  }
  return { ok: false as const, errors }
}

export function sortedSegments(segments: readonly Segment[]): Segment[] {
  return [...segments].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end))
}

export function highlightSegment(segment: Segment, filters: readonly Filter[]) {
  const confirmed = filters.filter(f => segment[f] === 'yes')
  const unconfirmed = filters.filter(f => segment[f] === 'unknown')
  return { confirmed, unconfirmed, tone: confirmed.length ? 'alert' : unconfirmed.length ? 'unknown' : 'plain' }
}

export function confirmedReentry(segments: readonly Segment[]) {
  return sortedSegments(segments).filter(segment => segment.reentry === 'yes')
}

export const FILTER_NAMES = { sound: '突发强声', flash: '闪光' } as const
export const STATUS_NAMES = { yes: '有', no: '无', unknown: '未确认' } as const
export const REENTRY_NAMES = { yes: '可重新入场', no: '此段不可重新入场', unknown: '返场未确认' } as const

export function formatDate(date: string) {
  const [year, month, day] = date.split('-')
  return year + ' 年 ' + Number(month) + ' 月 ' + Number(day) + ' 日'
}

export function emptySegment(id = crypto.randomUUID()): Segment {
  return { id, title: '', start: '', end: '', sound: 'unknown', flash: 'unknown', reentry: 'unknown', note: '', reentryNote: '' }
}

export function emptyEvent(): EventCard {
  return { title: '', date: '', venue: '', isDemo: false, quietArea: '', source: '', checkedAt: '', segments: [emptySegment()] }
}
