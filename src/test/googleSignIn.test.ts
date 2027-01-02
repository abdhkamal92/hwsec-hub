import { describe, expect, it } from 'vitest'
import { APP_RETURN, parseReturn } from '../lib/googleSignIn'

describe('return from Google', () => {
  it('reads the code on the website and in the apps', () => {
    expect(parseReturn('https://hub.example/?code=abc')).toEqual({ code: 'abc' })
    expect(parseReturn(`${APP_RETURN}?code=abc`)).toEqual({ code: 'abc' })
  })
  it('ignores the app\'s own addresses', () => {
    for (const u of ['https://hub.example/', 'https://hub.example/#/academy/3.2', 'app://hub/#/settings', 'content://media/1.pdf', 'nonsense']) expect(parseReturn(u)).toBeNull()
  })
  it('explains a refused account, in the query or the fragment', () => {
    const q = 'error=access_denied&error_description=Signups+not+allowed+for+this+instance'
    for (const u of [`https://hub.example/?${q}`, `https://hub.example/#${q}`, `${APP_RETURN}?${q}#${q}`]) expect(parseReturn(u)?.error).toMatch(/does not belong/)
    expect(parseReturn('https://hub.example/?error=server_error')?.error).toMatch(/server_error/)
  })
})
