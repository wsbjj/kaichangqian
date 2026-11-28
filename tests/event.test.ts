import { describe, expect, it } from 'vitest'
import { confirmedReentry, highlightSegment, isCalendarDate, sortedSegments, validateEvent } from '../src/domain/event'
import { demoEvent } from '../src/fixtures/demo'

describe('活动与节目', () => {
  it('四段示例能通过校验；反序输入也按开场时间排序，不改原数组', () => {
    const demo = demoEvent(); demo.segments.reverse()
    expect(validateEvent(demo).ok).toBe(true)
    expect(sortedSegments(demo.segments).map(s => s.start)).toEqual(['19:00', '19:10', '19:25', '19:35'])
    expect(demo.segments[0].id).toBe('choir')
  })
  it('忽略其他筛选维度，把已知强声和未确认闪光分开', () => {
    const [opening, band] = demoEvent().segments
    expect(highlightSegment(opening, ['sound'])).toEqual({ confirmed: [], unconfirmed: [], tone: 'plain' })
    expect(highlightSegment(opening, ['flash'])).toEqual({ confirmed: [], unconfirmed: ['flash'], tone: 'unknown' })
    expect(highlightSegment({ ...band, flash: 'unknown' }, ['sound', 'flash'])).toEqual({ confirmed: ['sound'], unconfirmed: ['flash'], tone: 'alert' })
  })
  it('缺失声光及返回状态默认未确认，已确认的返回名单只含中场', () => {
    const event = demoEvent()
    const { sound, flash, reentry, ...opening } = event.segments[0]
    const result = validateEvent({ ...event, segments: [opening, ...event.segments.slice(1)] })
    expect(result.ok && result.value.segments[0]).toMatchObject({ sound: 'unknown', flash: 'unknown', reentry: 'unknown' })
    expect(result.ok && confirmedReentry(result.value.segments).map(s => s.start)).toEqual(['19:25'])
  })
  it('拒绝无效日期、跨夜或等长时段，并把问题定位到具体字段', () => {
    const event = demoEvent(); event.date = '2026-02-29'; event.segments[0].end = '19:00'; event.segments[1].end = '00:10'
    const result = validateEvent(event)
    expect(result.ok || Object.keys(result.errors)).toEqual(expect.arrayContaining(['date', 'segments.0.end', 'segments.1.end']))
    expect(isCalendarDate('2028-02-29')).toBe(true)
  })
  it('只接受已知状态和唯一节目编号', () => {
    const event = demoEvent()
    expect(validateEvent({ ...event, segments: [{ ...event.segments[0], flash: 'other' }] }).ok).toBe(false)
    expect(validateEvent({ ...event, segments: [event.segments[0], event.segments[0]] }).ok).toBe(false)
  })
})
