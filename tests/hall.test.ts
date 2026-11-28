import { describe, expect, it } from 'vitest'
import { validateEvent } from '../src/domain/event'
import { coverageType, covers, devicesForProgram, hallSeats, type Device } from '../src/domain/hall'
import { demoEvent } from '../src/fixtures/demo'

const speaker: Device = { id: 's', name: '音响', kind: 'sound', x: 50, y: 30, range: 10, spread: 90, direction: 0 }

describe('礼堂声光覆盖', () => {
  it('覆盖判定同时约束距离和朝向，并包含扇形边界', () => {
    expect(covers(speaker, { x: 50, y: 40 })).toBe(true)
    expect(covers(speaker, { x: 54, y: 34 })).toBe(true)
    expect(covers(speaker, { x: 50, y: 41 })).toBe(false)
    expect(covers(speaker, { x: 55, y: 34 })).toBe(false)
    expect(covers({ ...speaker, direction: 180 }, { x: 49, y: 21 })).toBe(true)
    expect(covers({ ...speaker, direction: -90 }, { x: 43, y: 30 })).toBe(true)
  })
  it('不同节目能让同一座位在声光重叠与未标记之间切换', () => {
    const hall = demoEvent().hall!
    const seats = hallSeats(hall)
    expect(new Set(seats.map(seat => seat.id)).size).toBe(112)
    const band = devicesForProgram(hall, 'band')
    const frontSeat = seats.find(seat => seat.id === 'B05')!
    expect(coverageType(band.filter(device => covers(device, frontSeat)))).toBe('both')
    expect(coverageType(devicesForProgram(hall, 'break').filter(device => covers(device, frontSeat)))).toBe('clear')
    expect(devicesForProgram(hall, 'opening').map(device => device.kind)).toEqual(['light', 'light'])
  })
  it('顶灯按节目启用，覆盖从灯下向四周延伸，不受朝向限制', () => {
    const hall = demoEvent().hall!
    const ceiling = devicesForProgram(hall, 'break').find(device => device.id === 'ceiling-rear')!
    expect(ceiling).toBeDefined()
    expect(devicesForProgram(hall, 'band').some(device => device.id === ceiling.id)).toBe(false)
    expect(covers(ceiling, { x: 50, y: 36 })).toBe(true)
    expect(covers(ceiling, { x: 50, y: 56 })).toBe(true)
    expect(covers(ceiling, { x: 62, y: 46 })).toBe(false)
  })
  it('拒绝无效的范围和指向已不存在节目的设备', () => {
    const event = demoEvent()
    event.hall!.devices[0].range = 500
    expect(validateEvent(event)).toMatchObject({ ok: false, errors: { 'hall.devices.0.range': expect.any(String) } })
    event.hall!.devices[0] = { ...speaker, segments: ['removed'] }
    expect(validateEvent(event)).toMatchObject({ ok: false, errors: { hall: expect.any(String) } })
  })
})
