import { describe, expect, it } from 'vitest'
import { DRAFT_KEY, readDraft, saveDraft } from '../src/storage/draft'
import { demoEvent } from '../src/fixtures/demo'

function memoryStorage() {
  const map = new Map<string, string>()
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v) } }
}

describe('本地草稿', () => {
  it('可保存空白的可编辑草稿，保留未完成字段', () => {
    const db = memoryStorage(); const draft = demoEvent(); draft.title = ''; draft.segments[0].start = ''
    expect(saveDraft(draft, db)).toBe(true)
    expect(readDraft(db)).toEqual({ event: draft, problem: false })
  })
  it('区分没有草稿、损坏草稿和储存不可用', () => {
    const db = memoryStorage()
    expect(readDraft(db)).toEqual({ event: null, problem: false })
    db.setItem(DRAFT_KEY, '{')
    expect(readDraft(db)).toEqual({ event: null, problem: true })
    db.setItem(DRAFT_KEY, JSON.stringify({ version: 2, event: demoEvent() }))
    expect(readDraft(db)).toEqual({ event: null, problem: true })
    const denied = { ...db, setItem: () => { throw new Error('denied') } }
    expect(saveDraft(demoEvent(), denied)).toBe(false)
  })
})
