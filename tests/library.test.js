import { beforeEach, describe, expect, it, vi } from 'vitest'

const shell = vi.hoisted(() => ({ library: /** @type {any} */ ({}), truncated: false }))

vi.mock('../src/lib/core/bridge.js', async (original) => ({
  .../** @type {object} */ (await original()),
  loadLibrary: async () => ({ romRoot: 'E:\\roms', driveId: 'E:\\|RELIX', mediaBase: null, gamelists: {}, covers: {}, ...shell.library }),
  scanRoms: async (/** @type {string[]} */ ids) =>
    Object.fromEntries(
      ids.map((id) => [id, { folder: id, files: id === 'psx' || id === 'ps2' ? ['Game (USA).chd'] : [], truncated: shell.truncated }]),
    ),
}))

const { library } = await import('../src/lib/ui/library.svelte.js')

const GOOD = '<gameList><game><path>./Game (USA).chd</path><name>A good name</name></game></gameList>'

beforeEach(() => {
  localStorage.clear()
  shell.library = {}
  shell.truncated = false
})

describe("ES-DE's gamelists are optional", () => {
  it('a damaged one leaves its games with their file names, and the other consoles as always', async () => {
    shell.library = { gamelists: { psx: '<gameList><game>', ps2: GOOD } }
    await library.load()
    expect(library.status).toBe('ready')
    expect(library.gamesFor('psx').map((g) => g.name)).toEqual(['Game'])
    expect(library.gamesFor('ps2').map((g) => g.name)).toEqual(['A good name'])
    expect(Object.keys(library.gamelistErrors)).toEqual(['psx'])
  })

  it('one the shell could not read is reported too', async () => {
    shell.library = { gamelists: { ps2: GOOD }, gamelistErrors: { psx: 'unreadable' } }
    await library.load()
    expect(library.status).toBe('ready')
    expect(library.gamelistErrors).toEqual({ psx: 'unreadable' })
  })

  it('loading again without problems forgets the errors', async () => {
    shell.library = { gamelists: { psx: '<gameList><game>' } }
    await library.load()
    shell.library = { gamelists: { psx: GOOD } }
    await library.load()
    expect(library.gamelistErrors).toEqual({})
  })
})

it('a console with more files than the shell lists is marked', async () => {
  shell.truncated = true
  await library.load()
  expect(library.scans.psx.truncated).toBe(true)
  shell.truncated = false
  await library.rescan(['psx'])
  expect(library.scans.psx.truncated).toBeUndefined()
})
