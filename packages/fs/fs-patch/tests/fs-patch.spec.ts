import { describe, expect, it } from 'vitest'
import { applyHunks, parsePatch, PatchParseError } from '../src/index.ts'

describe('@aethroxis/fs-patch', () => {
  it('parses add, update, and delete operations across multiple files', () => {
    const patch = [
      '*** Begin Patch',
      '*** Add File: src/new.ts',
      '+export const added = true',
      '*** Update File: src/app.ts',
      '@@ export function run()',
      ' const a = 1',
      '-const b = 2',
      '+const b = 3',
      '*** Delete File: src/old.ts',
      '*** End Patch',
    ].join('\n')

    const ops = parsePatch(patch)
    expect(ops).toHaveLength(3)
    expect(ops[0]).toEqual({
      kind: 'add',
      path: 'src/new.ts',
      lineNumber: 2,
      content: 'export const added = true\n',
    })
    expect(ops[1]?.kind).toBe('update')
    expect(ops[2]).toEqual({
      kind: 'delete',
      path: 'src/old.ts',
      lineNumber: 9,
    })
  })

  it('applies hunks atomically with whitespace-tolerant matching', () => {
    const before = 'export function run() {\n  const a = 1\n  const b = 2\n}\n'
    const patch = [
      '*** Begin Patch',
      '*** Update File: src/app.ts',
      '@@ export function run() {',
      '   const a = 1',
      '-  const b = 2',
      '+  const b = 42',
      '*** End Patch',
    ].join('\n')

    const [op] = parsePatch(patch)
    if (op?.kind !== 'update') throw new Error('expected update op')
    const result = applyHunks(before, op.hunks)
    expect(result).toEqual({
      ok: true,
      after: 'export function run() {\n  const a = 1\n  const b = 42\n}\n',
    })
  })

  it('returns structured failure diagnostics without partial text', () => {
    const patch = [
      '*** Begin Patch',
      '*** Update File: src/app.ts',
      '@@ missing anchor',
      '-old',
      '+new',
      '*** End Patch',
    ].join('\n')

    const [op] = parsePatch(patch)
    if (op?.kind !== 'update') throw new Error('expected update op')
    const result = applyHunks('hello\n', op.hunks)
    expect(result).toEqual({
      ok: false,
      failure: {
        hunkLineNumber: 3,
        stage: 'context',
        searchStart: 0,
        pattern: ['missing anchor'],
      },
    })
  })

  it('rejects malformed patches with line-numbered errors', () => {
    expect(() => parsePatch('not a patch')).toThrow(PatchParseError)
  })
})
