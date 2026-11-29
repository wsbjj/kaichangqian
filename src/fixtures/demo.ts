import type { EventCard } from '../domain/event'

const demo: EventCard = {
  title: '冬夜校园晚会', date: '2026-12-05', venue: '星桥校园 · 学生活动中心', isDemo: true,
  quietArea: '一楼侧厅。出主厅后向左，沿走廊到「安静休息区」标牌处。',
  source: '虚构的彩排流程单 · 灯光与音控', checkedAt: '2026-11-29T19:00',
  visit: { doors: '18:40', arrival: '从学生活动中心东门进，沿一楼走廊到主厅入口。', facilities: '一楼大厅设洗手间；无台阶路线请向引导志愿者确认。', help: '主厅入口的志愿者可指引座位和安静区。' },
  hall: { rows: 8, side: 4, center: 6, landmarks: { leftWindows: true, rightWindows: true, leftExit: true, rightExit: true, rearExit: true }, devices: [
    { id: 'speaker-left', kind: 'sound', name: '左侧主音响', x: 19, y: 12, direction: 23, range: 37, spread: 66, segments: ['band'] },
    { id: 'speaker-right', kind: 'sound', name: '右侧主音响', x: 81, y: 12, direction: -23, range: 37, spread: 66, segments: ['band'] },
    { id: 'light-left', kind: 'light', name: '舞台左侧灯', x: 36, y: 8, direction: 4, range: 27, spread: 39, segments: ['opening', 'band'] },
    { id: 'light-right', kind: 'light', name: '舞台右侧灯', x: 64, y: 8, direction: -4, range: 27, spread: 39, segments: ['opening', 'band'] },
    { id: 'ceiling-front', kind: 'light', mount: 'ceiling', name: '前区顶灯', x: 50, y: 21, direction: 0, range: 10, spread: 60, segments: ['choir'] },
    { id: 'ceiling-rear', kind: 'light', mount: 'ceiling', name: '后区顶灯', x: 50, y: 46, direction: 0, range: 11, spread: 60, segments: ['break', 'choir'] },
  ] },
  segments: [
    { id: 'opening', title: '主持开场', start: '19:00', end: '19:10', sound: 'no', flash: 'unknown', reentry: 'unknown', note: '主持人介绍节目，有背景音乐；灯光安排尚未确认。', reentryNote: '' },
    { id: 'band', title: '乐队演出', start: '19:10', end: '19:25', sound: 'yes', flash: 'no', reentry: 'no', cue: '乐队一开场就有一记重鼓声。', note: '随后是扩音演奏，舞台灯持续亮起，无频闪。', reentryNote: '如需离开，沿主厅侧门出去；中场休息时再进场。' },
    { id: 'break', title: '中场休息', start: '19:25', end: '19:35', sound: 'no', flash: 'no', reentry: 'yes', note: '舞台音响暂停，后区顶灯开启，侧厅可休息。', reentryNote: '可从侧门重新入场，由现场志愿者引导。' },
    { id: 'choir', title: '合唱', start: '19:35', end: '19:50', sound: 'no', flash: 'no', reentry: 'unknown', note: '有扩音，未安排频闪。只想听合唱，可以在中场到达。', reentryNote: '' },
  ],
}

export function demoEvent(): EventCard { return structuredClone(demo) }
