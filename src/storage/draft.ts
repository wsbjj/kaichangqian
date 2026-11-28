import * as v from 'valibot'
import { DraftEventSchema, type EventCard } from '../domain/event'

export const DRAFT_KEY = 'kaichangqian.draft'
const DraftSchema = v.strictObject({ version: v.literal(1), event: DraftEventSchema })
type DraftStorage = Pick<Storage, 'getItem' | 'setItem'>

type ReadResult = { event: EventCard | null; problem: boolean }
export function readDraft(storage?: DraftStorage): ReadResult {
  try {
    const text = (storage ?? window.localStorage).getItem(DRAFT_KEY)
    if (text === null) return { event: null, problem: false }
    if (text.length > 65_536) return { event: null, problem: true }
    const parsed = v.safeParse(DraftSchema, JSON.parse(text))
    return parsed.success ? { event: parsed.output.event, problem: false } : { event: null, problem: true }
  } catch {
    return { event: null, problem: true }
  }
}

export function saveDraft(event: EventCard, storage?: DraftStorage): boolean {
  const parsed = v.safeParse(DraftSchema, { version: 1, event })
  if (!parsed.success) return false
  try {
    ;(storage ?? window.localStorage).setItem(DRAFT_KEY, JSON.stringify(parsed.output))
    return true
  } catch {
    return false
  }
}
