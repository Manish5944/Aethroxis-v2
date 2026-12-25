import { describe, expect, it } from 'vitest'
import { reminderLanguage, renderReminder } from '../src/reminder.ts'

describe('@aethroxis/latest-reminder', () => {
  it('selects supported reminder languages and falls back to English', () => {
    expect(reminderLanguage('en-US')).toBe('en')
    expect(reminderLanguage('zh-CN')).toBe('zh')
    expect(reminderLanguage('hi-IN')).toBe('en')
  })

  it('renders deterministic date, weekday, platform, and language metadata', () => {
    const instant = Date.UTC(2026, 11, 25, 6, 0, 0)
    expect(renderReminder(instant, 'UTC', 'en')).toBe('2026-12-25,Friday,,Web,English')
  })

  it('rejects invalid IANA time zones', () => {
    expect(() => renderReminder(0, 'Invalid/Zone', 'en')).toThrow(RangeError)
  })
})
