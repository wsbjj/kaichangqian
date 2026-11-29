import { FILTER_NAMES, confirmedReentry, sortedSegments, type EventCard, type Filter, type Segment } from './event'

export function programTiming(segments: readonly Segment[]) {
  let start = '', end = ''
  for (const segment of segments) {
    if (!start || segment.start < start) start = segment.start
    if (segment.end > end) end = segment.end
  }
  return start && end ? start + '–' + end : ''
}

export function visitGuide(event: EventCard) {
  const segments = sortedSegments(event.segments)
  const filters = ['sound', 'flash'] as const
  const collect = (filter: Filter, status: 'yes' | 'unknown') => segments.filter(segment => segment[filter] === status)
  const next = confirmedReentry(segments)[0]
  const cues = filters.map(filter => {
    const known = collect(filter, 'yes')
    const unknown = collect(filter, 'unknown')
    const first = known[0] ?? unknown[0]
    return {
      filter, label: FILTER_NAMES[filter], known, unknown,
      tone: known.length ? 'alert' : unknown.length ? 'check' : 'plain',
      title: first ? first.start + ' · ' + first.title : '各段均标记为无',
      detail: known.length ? first.cue || '此段明确标有' + FILTER_NAMES[filter] : unknown.length ? '此段的' + FILTER_NAMES[filter] + '安排尚未确认' : '以主办方目前记录为准',
    } as const
  })
  const visit = event.visit
  const stops = [
    ...(visit?.doors || visit?.arrival ? [{ key: 'arrival', title: visit.doors ? visit.doors + ' 开放入场' : '怎样到达', detail: visit.arrival || '' }] : []),
    ...(event.quietArea ? [{ key: 'rest', title: '找个地方休息', detail: event.quietArea }] : []),
    ...(visit?.facilities ? [{ key: 'facilities', title: '场馆设施', detail: visit.facilities }] : []),
    ...(visit?.help ? [{ key: 'help', title: '需要帮助', detail: visit.help }] : []),
  ]
  return { segments, cues, next, stops, time: programTiming(segments) }
}
