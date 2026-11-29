import * as v from 'valibot'
import { confirmedReentry, EventSchema, FILTER_NAMES, REENTRY_NAMES, sortedSegments, STATUS_NAMES, validateEvent, type EventCard } from '../../domain/event'
import { DEVICE_LABELS, devicesForProgram, hallSeats } from '../../domain/hall'
import { visitGuide } from '../../domain/visitGuide'

export const MAX_FRAGMENT_LENGTH = 4_096
const PREFIX = '#card='
const VERSION = 'v1'
const isoTime = v.pipe(v.string(), v.check(s => {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s)) return false
  const date = new Date(s)
  return !Number.isNaN(date.valueOf()) && date.toISOString() === s
}))
const SnapshotSchema = v.strictObject({ createdAt: isoTime, event: EventSchema })
export type CardSnapshot = v.InferOutput<typeof SnapshotSchema>
export type SnapshotProblem = 'too-long' | 'unknown-version' | 'invalid'
export const SNAPSHOT_MESSAGES: Record<SnapshotProblem, string> = {
  'too-long': '观演卡链接太长。请缩短节目说明，或请主办方提供文字版。',
  'unknown-version': '此链接使用了当前页面不支持的观演卡版本，请向主办方索取新版链接。',
  invalid: '观演卡链接不完整或内容无效，请确认复制了完整链接。',
}
const failed = (reason: SnapshotProblem) => ({ ok: false as const, reason })

function encodeBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  return btoa(bytes.reduce((out, value) => out + String.fromCharCode(value), ''))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function decodeBase64Url(input: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(input) || input.length % 4 === 1) throw new Error('Invalid base64url')
  const binary = atob(input.replace(/-/g, '+').replace(/_/g, '/'))
  // Reject alternate encodings with non-zero padding bits as incomplete/broken links.
  if (btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') !== input) throw new Error('Non-canonical base64url')
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, c => c.charCodeAt(0)))
}

export function encodeSnapshot(input: unknown, createdAt = new Date().toISOString()) {
  const parsed = v.safeParse(SnapshotSchema, { event: input, createdAt })
  if (!parsed.success) return failed('invalid')
  const fragment = PREFIX + VERSION + '.' + encodeBase64Url(JSON.stringify(parsed.output))
  if (fragment.length > MAX_FRAGMENT_LENGTH) return failed('too-long')
  return { ok: true as const, fragment }
}

export function decodeSnapshot(fragment: string) {
  if (fragment.length > MAX_FRAGMENT_LENGTH) return failed('too-long')
  const match = /^#card=(v\d+)\.([A-Za-z0-9_-]+)$/.exec(fragment)
  if (!match) return failed('invalid')
  if (match[1] !== VERSION) return failed('unknown-version')
  try {
    const value = JSON.parse(decodeBase64Url(match[2]))
    const parsed = v.safeParse(SnapshotSchema, value)
    return parsed.success ? { ok: true as const, value: parsed.output } : failed('invalid')
  } catch {
    return failed('invalid')
  }
}

export function snapshotUrl(fragment: string, currentUrl: string) {
  const url = new URL(currentUrl)
  url.search = ''
  url.hash = fragment
  return url.href
}

export function toPlainText(event: EventCard): string {
  const parsed = validateEvent(event)
  if (!parsed.ok) return ''
  const e = parsed.value
  const lines = [e.title + (e.isDemo ? '（虚构场次）' : ''), e.date + (e.venue ? ' · ' + e.venue : ''), '安静区：' + (e.quietArea || '位置未确认'), '信息来源：' + (e.source || '未填写'), '核实时间：' + (e.checkedAt ? e.checkedAt.replace('T', ' ') : '未填写')]
  const returnTimes = confirmedReentry(e.segments).map(s => s.start + '–' + s.end)
  for (const stop of visitGuide(e).stops.filter(stop => stop.key !== 'rest')) lines.push(stop.title + (stop.detail ? '：' + stop.detail : ''))
  lines.push('已确认返场：' + (returnTimes.join('、') || '尚无已确认的时段'), '', '节目时间线（预计）')
  for (const s of sortedSegments(e.segments)) {
    lines.push(s.start + '–' + s.end + ' ' + s.title, FILTER_NAMES.sound + '：' + STATUS_NAMES[s.sound] + '；' + FILTER_NAMES.flash + '：' + STATUS_NAMES[s.flash] + '；' + REENTRY_NAMES[s.reentry])
    if (e.hall) {
      const devices = devicesForProgram(e.hall, s.id)
      if (devices.length) lines.push('图上启用设备：' + devices.map(device => DEVICE_LABELS[device.kind] + ' · ' + device.name).join('、'))
    }
    if (s.cue) lines.push('感官提示：' + s.cue)
    if (s.note) lines.push(s.note)
    if (s.reentryNote) lines.push(s.reentryNote)
  }
  if (e.hall) lines.push('', '礼堂：' + e.hall.rows + ' 排，共 ' + hallSeats(e.hall).length + ' 座。逐座覆盖请查看网页座位图。')
  return lines.join('\n')
}
