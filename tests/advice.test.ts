import { describe, expect, it } from 'vitest'
import { recommendSeats, seatExposureItems, skippedIds } from '../src/domain/advice'
import { hallSeats } from '../src/domain/hall'
import { demoEvent } from '../src/fixtures/demo'

const seat = (id: string) => hallSeats(demoEvent().hall!).find(seat => seat.id === id)!

describe('观演建议', () => {
  it('从选择中收集跳过的节目编号', () => {
    expect([...skippedIds({ band: 'skip', choir: 'watch', opening: 'pending' })]).toEqual(['band'])
    expect(skippedIds(undefined).size).toBe(0)
  })
  it('列出座位在每个节目中被敏感设备覆盖的情况', () => {
    const event = demoEvent()
    const items = seatExposureItems(event.hall!, event.segments, ['sound'], seat('B05'), new Set())
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ segment: { id: 'band' }, concerns: ['sound'], devices: ['左侧主音响'] })
  })
  it('同时关注声光时，未确认的闪光也计入，权重减半', () => {
    const event = demoEvent()
    const advice = recommendSeats(event.hall!, event.segments, ['sound', 'flash'])
    const b05 = advice.find(item => item.seat.id === 'B05')!
    expect(b05.score).toBeCloseTo(1.5)
    expect(b05.items.map(item => item.segment.id)).toEqual(['opening', 'band'])
    expect(b05.items[0]).toMatchObject({ concerns: ['flash'], devices: ['舞台左侧灯'] })
  })
  it('跳过的节目不参与评分', () => {
    const event = demoEvent()
    const advice = recommendSeats(event.hall!, event.segments, ['sound', 'flash'], skippedIds({ band: 'skip' }))
    const b05 = advice.find(item => item.seat.id === 'B05')!
    expect(b05.score).toBeCloseTo(0.5)
    expect(b05.items.map(item => item.segment.id)).toEqual(['opening'])
  })
  it('远处无覆盖的座位得分为零', () => {
    const event = demoEvent()
    const advice = recommendSeats(event.hall!, event.segments, ['sound', 'flash'])
    const a14 = advice.find(item => item.seat.id === 'A14')!
    expect(a14.score).toBe(0)
    expect(a14.items).toHaveLength(0)
  })
  it('推荐按得分升序排列，前三名均为无暴露座位', () => {
    const event = demoEvent()
    const advice = recommendSeats(event.hall!, event.segments, ['sound', 'flash'])
    expect(advice).toHaveLength(112)
    expect(advice[0].score).toBe(0)
    expect(advice.slice(0, 3).every(item => item.score === 0)).toBe(true)
    for (let index = 1; index < advice.length; index++) expect(advice[index].score).toBeGreaterThanOrEqual(advice[index - 1].score)
    expect(advice.slice(0, 3).some(item => item.seat.id === 'B05')).toBe(false)
  })
  it('未选择敏感项时不给出推荐', () => {
    const event = demoEvent()
    expect(recommendSeats(event.hall!, event.segments, [])).toEqual([])
    expect(seatExposureItems(event.hall!, event.segments, [], seat('B05'), new Set())).toEqual([])
  })
})
