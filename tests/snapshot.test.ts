import { describe, expect, it } from 'vitest'
import { decodeSnapshot, encodeSnapshot, MAX_FRAGMENT_LENGTH, snapshotUrl, toPlainText } from '../src/features/share/snapshot'
import { demoEvent } from '../src/fixtures/demo'

const createdAt = '2026-11-29T09:30:00.000Z'
function rawFragment(value: unknown) { return '#card=v1.' + Buffer.from(JSON.stringify(value)).toString('base64url') }

describe('只读分享快照', () => {
  it('事件中文、备注、来源和版本时间可以独立往返；旧链接不受草稿修改影响', () => {
    const draft = demoEvent()
    draft.segments[0].note += ' ⏳ / ? = #'
    const original = structuredClone(draft)
    const initial = encodeSnapshot(draft, createdAt)
    expect(initial.ok).toBe(true)
    if (!initial.ok) return
    expect(initial.fragment).toMatch(/^#card=v1\.[A-Za-z0-9_-]+$/)
    expect(initial.fragment.length).toBeLessThan(MAX_FRAGMENT_LENGTH)
    expect(snapshotUrl(initial.fragment, 'http://127.0.0.1:5173/sample/?draft=private#edit')).toBe('http://127.0.0.1:5173/sample/' + initial.fragment)
    draft.segments[0].title = '更新主持'
    const changed = encodeSnapshot(draft, '2026-11-29T09:31:00.000Z')
    expect(changed.ok && changed.fragment).not.toEqual(initial.fragment)
    expect(decodeSnapshot(initial.fragment)).toEqual({ ok: true, value: { event: original, createdAt } })
    expect(changed.ok && decodeSnapshot(changed.fragment)).toMatchObject({ ok: true, value: { event: { segments: [expect.objectContaining({ title: '更新主持' }), ...draft.segments.slice(1)] } } })
  })
  it('判断损坏、未知版本、错误字段和不合法时间', () => {
    expect(decodeSnapshot('#card=v1.!!!!!')).toMatchObject({ ok: false, reason: 'invalid' })
    expect(decodeSnapshot('#card=v1._w')).toMatchObject({ ok: false, reason: 'invalid' })
    expect(decodeSnapshot('#card=v3.YQ')).toMatchObject({ ok: false, reason: 'unknown-version' })
    expect(decodeSnapshot(rawFragment({ event: { ...demoEvent(), privateMemo: '不应进入链接' }, createdAt }))).toMatchObject({ ok: false, reason: 'invalid' })
    const event = demoEvent(); event.segments[0].end = '18:00'
    expect(encodeSnapshot(event, createdAt)).toMatchObject({ ok: false, reason: 'invalid' })
    expect(decodeSnapshot(rawFragment({ event: demoEvent(), createdAt: '2026-02-29T09:30:00.000Z' }))).toMatchObject({ ok: false, reason: 'invalid' })
  })
  it('长内容仍可导出文字版，但不生成超长链接；接收时先限制长度', () => {
    const event = demoEvent()
    delete event.hall
    event.segments = Array.from({ length: 12 }, (_, i) => ({ ...event.segments[0], id: 'row-' + i, note: '说明'.repeat(80) }))
    expect(encodeSnapshot(event, createdAt)).toMatchObject({ ok: false, reason: 'too-long' })
    expect(decodeSnapshot('#card=v1.' + 'A'.repeat(MAX_FRAGMENT_LENGTH))).toMatchObject({ ok: false, reason: 'too-long' })
    expect(toPlainText(event)).toContain('主持开场')
  })
  it('新版可读旧的无礼堂链接，并保留分享时的设备位置', () => {
    const { hall, ...legacy } = demoEvent()
    expect(decodeSnapshot(rawFragment({ event: legacy, createdAt }))).toEqual({ ok: true, value: { event: legacy, createdAt } })
    const event = { ...legacy, hall: hall! }
    const encoded = encodeSnapshot(event, createdAt)
    expect(encoded.ok).toBe(true)
    event.hall.devices[0].x = 95
    expect(encoded.ok && decodeSnapshot(encoded.fragment)).toMatchObject({ ok: true, value: { event: { hall: demoEvent().hall } } })
  })
  it('文字版保留虚构与未确认状态，返场摘要不列未确认时段', () => {
    const text = toPlainText(demoEvent())
    expect(text).toContain('冬夜校园晚会（虚构场次）')
    expect(text).toContain('闪光：未确认')
    expect(text.split('\n').find(line => line.startsWith('已确认返场'))).toBe('已确认返场：19:25–19:35')
  })
})
