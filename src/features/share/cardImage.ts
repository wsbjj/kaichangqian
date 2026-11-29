import { FILTER_NAMES, REENTRY_NAMES, STATUS_NAMES, confirmedReentry, formatDate, sortedSegments, type EventCard } from '../../domain/event'
import { COVERAGE_LABELS, HALL_DEPTH, HALL_WIDTH, HALL_WINDOW_ROWS, coverageType, covers, devicesForProgram, hallFacilities, hallSeats, isCeilingLight, sectorPath, type Coverage, type Hall, type HallSelection } from '../../domain/hall'
import headphones from '../../assets/fluent/headphones.png'
import tickets from '../../assets/fluent/tickets.png'
import microphone from '../../assets/fluent/microphone.png'
import { visitGuide } from '../../domain/visitGuide'

const WIDTH = 780, MARGIN = 35, PANEL = WIDTH - 2 * MARGIN
const INK = '#2b2340', MUTED = '#574965', PAPER = '#fff8ee', WHITE = '#fffdf7'
const LILAC = '#ead8fa', PEACH = '#ffdbbf', MINT = '#c1edda', GOLD = '#fff1ad'
const SEAT_COLOR: Record<Coverage, string> = { clear: '#a9a8c9', sound: '#fab387', light: '#cba6f7', both: '#eba0ac' }
type Canvas = CanvasRenderingContext2D

export function cardImageFilename(title: string) {
  const safe = title.replace(/[\/:*?"<>|\u0000-\u001f]/g, ' ').trim().replace(/[. ]+$/, '').slice(0, 60)
  return (safe || '开场前') + ' · 观演卡.png'
}

function round(ctx: Canvas, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string, line = 2) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r)
  ctx.fillStyle = fill; ctx.fill()
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke() }
}

function textStyle(ctx: Canvas, size: number, weight: number) {
  ctx.font = weight + ' ' + size + 'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'
}

function label(ctx: Canvas, text: string, x: number, y: number, size: number, weight = 600, fill = INK, align: CanvasTextAlign = 'left') {
  textStyle(ctx, size, weight)
  ctx.fillStyle = fill; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y)
}

function wrap(ctx: Canvas, value: string, size: number, weight: number, max: number) {
  textStyle(ctx, size, weight)
  return value.split(/\r?\n/).flatMap(paragraph => {
    const lines = ['']
    for (const char of paragraph) {
      const last = lines.length - 1
      if (lines[last] && ctx.measureText(lines[last] + char).width > max) lines.push(char.trimStart())
      else lines[last] += char
    }
    return lines
  })
}

function drawHall(ctx: Canvas, hall: Hall, selection: HallSelection, x: number, y: number, width: number) {
  const scale = width / HALL_WIDTH
  const active = devicesForProgram(hall, selection.programId || null)
  const facilities = hallFacilities(hall)
  const seats = hallSeats(hall)
  const seatSize = Math.min(4.16, 69 / (hall.side * 2 + hall.center), 57 / hall.rows)
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale)
  round(ctx, 0, 0, HALL_WIDTH, HALL_DEPTH, 2.4, '#28233e')
  round(ctx, 2, 2, 96, 61, 2.5, '#342d4c', '#807397', .25)
  const stage = new Path2D('M 29 2 H 71 V 9 Q 50 14 29 9 Z')
  ctx.fillStyle = '#5e487c'; ctx.fill(stage)
  ctx.strokeStyle = '#c9adf4'; ctx.lineWidth = .25; ctx.stroke(stage)
  ctx.save(); ctx.beginPath(); ctx.roundRect(2, 2, 96, 61, 2.5); ctx.clip()
  for (const device of active) {
    const ceiling = isCeilingLight(device)
    const path = ceiling ? new Path2D() : new Path2D(sectorPath(device))
    if (ceiling) path.arc(device.x, device.y, device.range, 0, 2 * Math.PI)
    ctx.fillStyle = device.kind === 'sound' ? '#fab38729' : '#cba6f73a'
    ctx.strokeStyle = device.kind === 'sound' ? '#fab387bd' : '#cba6f7c2'
    ctx.setLineDash(ceiling ? [.55, .4] : [])
    ctx.lineWidth = .26; ctx.fill(path); ctx.stroke(path)
  }
  ctx.restore()
  label(ctx, '舞 台', 50, 6.6, 2.5, 750, '#fff5ff', 'center')
  for (const seat of seats) {
    if (!seat.col) {
      label(ctx, seat.id[0], 4.9, seat.y, 1.75, 700, '#e1d8f0', 'center')
      label(ctx, seat.id[0], 95.1, seat.y, 1.75, 700, '#e1d8f0', 'center')
    }
    const tone = coverageType(active.filter(device => covers(device, seat)))
    const selected = seat.id === selection.seatId
    round(ctx, seat.x - seatSize / 2, seat.y - seatSize * .39, seatSize, seatSize * .78, .73, SEAT_COLOR[tone], selected ? GOLD : '#211932', selected ? .43 : .18)
    round(ctx, seat.x - seatSize * .33, seat.y + seatSize * .16, seatSize * .66, seatSize * .13, .17, '#2c214d55')
  }
  for (const wall of facilities.windows) for (const at of HALL_WINDOW_ROWS) {
    round(ctx, wall.x, at - 3.6, 1.75, 7.2, .45, '#a1dfef', '#f2fcff', .2)
    ctx.beginPath(); ctx.moveTo(wall.x, at); ctx.lineTo(wall.x + 1.75, at)
    ctx.moveTo(wall.x + .875, at - 3.6); ctx.lineTo(wall.x + .875, at + 3.6)
    ctx.strokeStyle = '#456681'; ctx.lineWidth = .18; ctx.stroke()
  }
  for (const exit of facilities.exits) {
    round(ctx, exit.x - 5.2, 59.65, 10.4, 3.9, .95, '#b2efce', '#e8ffed', .22)
    label(ctx, exit.label, exit.x, 61.6, 1.5, 800, '#19392f', 'center')
  }
  if (!facilities.hasRearExit) label(ctx, '入口 / 后场', 50, 61.5, 1.7, 650, '#e1d8f0', 'center')
  for (const device of active) {
    round(ctx, device.x - 1.23, device.y - 1.23, 2.46, 2.46, .76, SEAT_COLOR[device.kind], '#28233e', .2)
    label(ctx, isCeilingLight(device) ? '顶' : device.kind === 'sound' ? '声' : '光', device.x, device.y + .03, 1.27, 750, INK, 'center')
  }
  const chosen = seats.find(seat => seat.id === selection.seatId)
  if (chosen) label(ctx, '✓', chosen.x, chosen.y - .12, 2.05, 900, INK, 'center')
  ctx.restore()
  return facilities
}

async function sticker(url: string) {
  const img = new Image()
  img.src = url
  try { await img.decode(); return img } catch { return null }
}

function badge(ctx: Canvas, x: number, y: number, size: number, angle: number, color: string, image: HTMLImageElement | null) {
  if (!image) return
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle)
  round(ctx, -size / 2 + 4, -size / 2 + 4, size, size, 20, INK)
  round(ctx, -size / 2, -size / 2, size, size, 20, color, INK)
  ctx.drawImage(image, -size * .41, -size * .41, size * .82, size * .82)
  ctx.restore()
}

export async function renderCardImage(event: EventCard, selection: HallSelection): Promise<Blob> {
  const art = await Promise.all([sticker(headphones), sticker(tickets), sticker(microphone)])
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  const segments = sortedSegments(event.segments)
  const guide = visitGuide(event)
  const program = segments.find(segment => segment.id === selection.programId)
  const title = wrap(ctx, event.title, 44, 850, 475)
  const info = wrap(ctx, formatDate(event.date) + (event.venue ? ' · ' + event.venue : ''), 19, 650, 475)
  const programText = program ? program.start + '–' + program.end + ' · ' + program.title : '全部节目 · 覆盖叠加'
  const hallTitle = wrap(ctx, programText, 18, 700, 650)
  const quiet = wrap(ctx, event.quietArea || '位置未确认，请询问现场工作人员。', 18, 500, 650)
  const reentry = confirmedReentry(segments)
  const reentryText = wrap(ctx, reentry.length ? reentry.map(segment => segment.start + '–' + segment.end + ' ' + segment.title).join('；') : '暂无已确认时段', 18, 500, 650)
  const source = wrap(ctx, '信息来源：' + (event.source || '未填写') + '　核实时间：' + (event.checkedAt ? event.checkedAt.replace('T', ' ') : '未填写'), 15, 500, PANEL)
  const timeline = segments.map(segment => ({
    segment,
    title: wrap(ctx, segment.title, 20, 770, 550),
    cue: segment.cue ? wrap(ctx, '注意时机：' + segment.cue, 17, 720, 550) : [],
    notes: [segment.note, segment.reentryNote].filter(Boolean).flatMap(note => wrap(ctx, note, 17, 500, 550)),
  }))
  const quickWidth = (PANEL - 20) / 3
  const quick = [
    ...guide.cues.map(cue => ({ label: cue.label, title: cue.title, detail: cue.detail + (cue.known.length + cue.unknown.length > 1 ? '；其余见时间线。' : ''), fill: cue.tone === 'alert' ? PEACH : cue.tone === 'check' ? GOLD : LILAC })),
    { label: '重新入场', title: guide.next ? guide.next.start + '–' + guide.next.end + ' · ' + guide.next.title : '暂无已确认的时段', detail: guide.next?.reentryNote || '如需离场，请问现场工作人员。', fill: MINT },
  ].map(item => ({ ...item, heading: wrap(ctx, item.title, 18, 770, quickWidth - 22), body: wrap(ctx, item.detail.replace(/([。！？])；/g, '$1'), 16, 500, quickWidth - 22) }))
  const quickHeight = Math.max(...quick.map(item => 54 + item.heading.length * 23 + item.body.length * 21))
  const routeRows = guide.stops.filter(stop => stop.key !== 'rest').map(stop => ({ title: stop.title, detail: stop.detail ? wrap(ctx, stop.detail, 17, 500, PANEL - 48) : [] }))
  const routeHeight = routeRows.length ? 58 + routeRows.reduce((sum, row) => sum + 37 + row.detail.length * 22, 0) : 0
  const headerHeight = Math.max(200, 108 + title.length * 53 + info.length * 26)
  const hallWidth = PANEL - 36
  const mapHeight = hallWidth * HALL_DEPTH / HALL_WIDTH
  const chosen = event.hall && hallSeats(event.hall).find(seat => seat.id === selection.seatId)
  const affected = chosen && event.hall ? devicesForProgram(event.hall, selection.programId || null).filter(device => covers(device, chosen)) : []
  const seatDetail = chosen ? wrap(ctx, chosen.label + ' · ' + chosen.block + ' · ' + (affected.length ? affected.map(device => device.name).join('、') : '当前节目未标记覆盖'), 17, 700, hallWidth - 24) : []
  const hallHeight = 105 + hallTitle.length * 23 + mapHeight + (seatDetail.length ? 12 + seatDetail.length * 23 : 0)
  const quietHeight = 86 + (quiet.length + reentryText.length) * 23
  const rowHeight = (row: typeof timeline[number]) => 43 + row.title.length * 25 + row.notes.length * 22 + (row.cue.length ? 9 + row.cue.length * 22 : 0)
  const height = Math.ceil(MARGIN + headerHeight + 25 + 43 + quickHeight + 25 + (event.hall ? hallHeight + 24 : 0) + 45 + timeline.reduce((sum, row) => sum + rowHeight(row) + 9, 0) + 12 + quietHeight + (routeHeight ? routeHeight + 15 : 0) + 21 + source.length * 20 + 64)
  // Keep the backing canvas within mobile limits even with long programs.
  const pixelRatio = Math.min(2, 4096 / height)
  canvas.width = Math.ceil(WIDTH * pixelRatio)
  canvas.height = Math.min(4096, Math.ceil(height * pixelRatio))
  ctx.scale(pixelRatio, pixelRatio)
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, WIDTH, height)
  ctx.fillStyle = '#6e4e891a'
  for (let y = 11; y < height; y += 17) for (let x = 11; x < WIDTH; x += 17) ctx.fillRect(x, y, 1.65, 1.65)

  let y = MARGIN
  round(ctx, MARGIN + 5, y + 5, PANEL, headerHeight, 23, INK)
  round(ctx, MARGIN, y, PANEL, headerHeight, 23, LILAC, INK, 2.6)
  round(ctx, MARGIN + 23, y + 19, 195, 29, 8, WHITE, INK, 1.6)
  label(ctx, '开场前 / 校园演出观演卡', MARGIN + 36, y + 33, 16, 760)
  if (event.isDemo) {
    round(ctx, WIDTH - MARGIN - 108, y + 17, 89, 29, 8, GOLD, INK, 1.6)
    label(ctx, '虚构场次', WIDTH - MARGIN - 63.5, y + 32, 15, 800, INK, 'center')
  }
  for (const [i, line] of title.entries()) label(ctx, line, MARGIN + 24, y + 80 + i * 53, 44, 850)
  for (const [i, line] of info.entries()) label(ctx, line, MARGIN + 26, y + 76 + title.length * 53 + i * 26, 19, 650, MUTED)
  label(ctx, '先看一眼，再决定怎么到场。', MARGIN + 26, y + headerHeight - 22, 16, 700, MUTED)
  badge(ctx, 578, y + 92, 66, -.16, MINT, art[0]); badge(ctx, 699, y + 88, 60, .21, PEACH, art[2]); badge(ctx, 638, y + 133, 84, -.13, GOLD, art[1])
  y += headerHeight + 25

  label(ctx, '开场前，一眼看重点', MARGIN, y + 16, 25, 850)
  if (guide.time) label(ctx, '预计演出 ' + guide.time, WIDTH - MARGIN, y + 18, 16, 750, MUTED, 'right')
  y += 43
  for (const [index, item] of quick.entries()) {
    const x = MARGIN + index * (quickWidth + 10)
    round(ctx, x + 2, y + 2, quickWidth, quickHeight, 11, INK)
    round(ctx, x, y, quickWidth, quickHeight, 11, item.fill, INK, 1.7)
    label(ctx, '0' + (index + 1) + ' / ' + item.label, x + 11, y + 21, 16, 850)
    for (const [i, line] of item.heading.entries()) label(ctx, line, x + 11, y + 48 + i * 23, 18, 770)
    for (const [i, line] of item.body.entries()) label(ctx, line, x + 11, y + 51 + item.heading.length * 23 + i * 21, 16, 500, MUTED)
  }
  y += quickHeight + 25

  if (event.hall) {
    round(ctx, MARGIN + 4, y + 4, PANEL, hallHeight, 19, INK)
    round(ctx, MARGIN, y, PANEL, hallHeight, 19, WHITE, INK)
    label(ctx, '01  /  礼堂座位图', MARGIN + 18, y + 25, 24, 850)
    for (const [i, line] of hallTitle.entries()) label(ctx, line, MARGIN + 19, y + 54 + i * 23, 18, 700, MUTED)
    const mapY = y + 46 + hallTitle.length * 23
    const facilities = drawHall(ctx, event.hall, selection, MARGIN + 18, mapY, hallWidth)
    const legend = mapY + mapHeight + 17
    for (const [i, [tone, name]] of Object.entries(COVERAGE_LABELS).entries()) {
      const x = MARGIN + 19 + i * 115
      round(ctx, x, legend - 7, 14, 14, 3, SEAT_COLOR[tone as Coverage], INK, 1)
      label(ctx, name, x + 20, legend, 15, 650, MUTED)
    }
    if (facilities.exits.length || facilities.windows.length) {
      label(ctx, [facilities.windows.length && '蓝色：窗户', facilities.exits.length && '绿色：出口'].filter(Boolean).join('　'), MARGIN + 19, legend + 23, 15, 600, MUTED)
    }
    if (seatDetail.length) {
      const seatY = legend + 37
      round(ctx, MARGIN + 18, seatY, hallWidth, seatDetail.length * 23 + 6, 7, LILAC)
      for (const [i, line] of seatDetail.entries()) label(ctx, line, MARGIN + 28, seatY + 14 + i * 23, 17, 700)
    }
    y += hallHeight + 24
  }

  label(ctx, (event.hall ? '02' : '01') + '  /  节目时间线', MARGIN, y + 18, 25, 850)
  label(ctx, '时间为预计', WIDTH - MARGIN, y + 20, 16, 700, MUTED, 'right')
  y += 45
  for (const row of timeline) {
    const { segment } = row
    const selected = program?.id === segment.id
    const h = rowHeight(row)
    round(ctx, MARGIN, y, PANEL, h, 12, selected ? LILAC : WHITE, selected ? INK : '#ccbcd7', selected ? 2 : 1.4)
    label(ctx, segment.start, MARGIN + 15, y + 22, 23, 850)
    label(ctx, '至 ' + segment.end, MARGIN + 15, y + 45, 16, 600, MUTED)
    for (const [i, line] of row.title.entries()) label(ctx, line, MARGIN + 130, y + 19 + i * 25, 20, 770)
    const tags = [
      { text: FILTER_NAMES.sound + '：' + STATUS_NAMES[segment.sound], fill: segment.sound === 'yes' ? PEACH : segment.sound === 'unknown' ? GOLD : '#f0eaf7' },
      { text: FILTER_NAMES.flash + '：' + STATUS_NAMES[segment.flash], fill: segment.flash === 'yes' ? PEACH : segment.flash === 'unknown' ? GOLD : '#f0eaf7' },
      { text: REENTRY_NAMES[segment.reentry], fill: segment.reentry === 'yes' ? MINT : '#f0eaf7' },
    ]
    let tx = MARGIN + 130
    const tagY = y + 7 + row.title.length * 25
    for (const tag of tags) {
      textStyle(ctx, 15, 680)
      const tw = ctx.measureText(tag.text).width + 14
      round(ctx, tx, tagY, tw, 22, 5, tag.fill)
      label(ctx, tag.text, tx + 7, tagY + 11, 15, 680)
      tx += tw + 6
    }
    let notesY = y + 41 + row.title.length * 25
    if (row.cue.length) {
      round(ctx, MARGIN + 124, notesY - 10, PANEL - 140, row.cue.length * 22 + 2, 6, '#fff1dc')
      for (const [i, line] of row.cue.entries()) label(ctx, line, MARGIN + 130, notesY + i * 22, 17, 720, '#743e29')
      notesY += row.cue.length * 22 + 9
    }
    for (const [i, line] of row.notes.entries()) label(ctx, line, MARGIN + 130, notesY + i * 22, 17, 500, MUTED)
    y += h + 9
  }

  y += 12
  round(ctx, MARGIN, y, PANEL, quietHeight, 14, MINT, INK)
  label(ctx, '安静区', MARGIN + 18, y + 22, 20, 800)
  for (const [i, line] of quiet.entries()) label(ctx, line, MARGIN + 18, y + 48 + i * 23, 18, 500)
  const reentryY = y + 53 + quiet.length * 23
  label(ctx, '已确认可重新入场', MARGIN + 18, reentryY, 19, 800)
  for (const [i, line] of reentryText.entries()) label(ctx, line, MARGIN + 18, reentryY + 25 + i * 23, 18, 500)
  y += quietHeight
  if (routeRows.length) {
    y += 15
    round(ctx, MARGIN, y, PANEL, routeHeight, 14, '#f5eafa', INK)
    label(ctx, '到场路线与设施', MARGIN + 18, y + 22, 21, 830)
    let stopY = y + 52
    for (const [i, row] of routeRows.entries()) {
      round(ctx, MARGIN + 17, stopY - 10, 24, 24, 6, GOLD, INK, 1)
      label(ctx, String(i + 1), MARGIN + 29, stopY + 2, 14, 800, INK, 'center')
      label(ctx, row.title, MARGIN + 52, stopY + 2, 18, 760)
      for (const [j, line] of row.detail.entries()) label(ctx, line, MARGIN + 52, stopY + 28 + j * 22, 17, 500, MUTED)
      stopY += 37 + row.detail.length * 22
    }
    y += routeHeight
  }
  y += 21
  for (const [i, line] of source.entries()) label(ctx, line, MARGIN, y + i * 20, 15, 500, MUTED)
  y += source.length * 20 + 4
  if (event.hall) label(ctx, '座位颜色为主办方标注，未标记区域仍可能受到现场声光影响。', MARGIN, y, 15, 550, MUTED)
  label(ctx, event.isDemo ? '虚构示例，请勿据此出行。' : '节目与入场安排以现场为准。', MARGIN, y + (event.hall ? 21 : 0), 15, 700, MUTED)

  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export failed')), 'image/png'))
}
