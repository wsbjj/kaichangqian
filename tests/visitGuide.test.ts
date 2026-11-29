import { describe, expect, it } from 'vitest'
import { validateEvent } from '../src/domain/event'
import { visitGuide } from '../src/domain/visitGuide'
import { demoEvent } from '../src/fixtures/demo'

describe('观演速览', () => {
  it('分别保留已标记与未确认的感官提示，且只推荐明确可返回的节目', () => {
    const event = demoEvent()
    event.segments.reverse()
    const guide = visitGuide(event)
    expect(guide.cues[0]).toMatchObject({ tone: 'alert', title: '19:10 · 乐队演出', detail: '乐队一开场就有一记重鼓声。' })
    expect(guide.cues[1]).toMatchObject({ tone: 'check', title: '19:00 · 主持开场' })
    expect(guide.next?.id).toBe('break')
    expect(guide.time).toBe('19:00–19:50')
    event.segments.forEach(segment => { segment.reentry = 'unknown' })
    expect(visitGuide(event).next).toBeUndefined()
  })

  it('旧卡片可以不填写到场指南，拒绝无效的开放入场时间', () => {
    const event = demoEvent()
    delete event.visit
    delete event.segments[1].cue
    expect(validateEvent(event).ok).toBe(true)
    expect(visitGuide(event).stops.map(stop => stop.key)).toEqual(['rest'])
    event.visit = { doors: '29:70' }
    expect(validateEvent(event)).toMatchObject({ ok: false, errors: { 'visit.doors': expect.any(String) } })
  })
})
