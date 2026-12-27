import { describe, expect, it } from 'vitest'
import { may, mayDelete, octal, symbolic } from '../lib/permlab'

describe('file permission lab logic', () => {
  it('shows a mode as octal and as letters', () => {
    expect(octal(0o640)).toBe('640')
    expect(symbolic(0o640)).toBe('rw-r-----')
    expect(symbolic(0o755)).toBe('rwxr-xr-x')
  })
  it('consults one class only', () => {
    expect(may(0o044, 'owner', 'read')).toBe(false)
    expect(may(0o044, 'other', 'read')).toBe(true)
    expect(may(0o600, 'group', 'read')).toBe(false)
  })
  it('lets root read and write, but run only with an x bit', () => {
    expect(may(0o000, 'root', 'write')).toBe(true)
    expect(may(0o644, 'root', 'run')).toBe(false)
    expect(may(0o744, 'root', 'run')).toBe(true)
  })
  it('decides deletion by the folder', () => {
    expect(mayDelete(0o755, 'owner')).toBe(true)
    expect(mayDelete(0o755, 'other')).toBe(false)
    expect(mayDelete(0o777, 'other')).toBe(true)
  })
})
