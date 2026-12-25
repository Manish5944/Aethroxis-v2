import { describe, expect, it, vi } from 'vitest'
import { apply, inject, name } from '../src/index.ts'

describe('@aethroxis/progress-updates', () => {
  it('registers the behavior:progress-updates section at BEHAVIOR_PROGRESS_UPDATES order', () => {
    expect(name).toBe('progress-updates')
    expect(inject).toEqual(['systemPrompt'])

    const section = vi.fn()
    const getSectionOrder = vi.fn(() => 100)
    apply({
      systemPrompt: {
        section,
        getSectionOrder,
      },
    } as never)

    expect(getSectionOrder).toHaveBeenCalledWith('BEHAVIOR_PROGRESS_UPDATES')
    expect(section).toHaveBeenCalledWith({
      name: 'behavior:progress-updates',
      order: 100,
      text: "Send the user a 1–2 sentence update before starting and at natural checkpoints so they can follow along. Say what you just found or finished, and what you're doing next.",
    })
  })
})
