import { beforeEach, describe, expect, it, vi } from 'vitest'

/** The shell: how long saving takes, and what it was asked to open */
const shell = vi.hoisted(() => ({
  launched: /** @type {string[]} */ ([]),
  save: /** @type {() => Promise<void>} */ (async () => {}),
  launch: /** @type {() => Promise<void>} */ (async () => {}),
}))

vi.mock('../src/lib/core/bridge.js', async (original) => ({
  .../** @type {object} */ (await original()),
  mode: 'xbox',
  memoryUsage: async () => null,
  loadUserData: async () => ({ driveId: 'E:\\|RELIX', text: null, source: null }),
  saveUserData: () => shell.save(),
  appendLog: () => {},
  launch: (/** @type {string} */ uri) => {
    shell.launched.push(uri)
    return shell.launch()
  },
  loadLibrary: async () => ({ romRoot: 'E:\\roms', driveId: 'E:\\|RELIX', mediaBase: null, gamelists: {}, covers: {} }),
  scanRoms: async (/** @type {string[]} */ ids) =>
    Object.fromEntries(ids.map((id) => [id, { folder: id, files: id === 'ps2' ? ['Okami (USA).chd', 'Ico (USA).chd'] : [] }])),
}))
vi.mock('../src/lib/ui/sound.js', () => ({ sound: { select() {}, error() {}, back() {} } }))

const { launcher } = await import('../src/lib/ui/launcher.svelte.js')
const { library } = await import('../src/lib/ui/library.svelte.js')
const { userData } = await import('../src/lib/ui/userData.svelte.js')

const HOME = /** @type {any} */ ({ view: 'home' })
const okami = () => library.byId.get('ps2/Okami (USA).chd')
const ico = () => library.byId.get('ps2/Ico (USA).chd')

/** A promise that ends when the test says so */
function gate() {
  let open = () => {}
  const wait = new Promise((/** @type {(value?: any) => void} */ resolve) => (open = resolve))
  return { open: () => open(), wait }
}

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date('2026-12-01T20:00:00Z') })
  shell.launched = []
  shell.save = async () => {}
  shell.launch = async () => {}
  launcher.back()
  await userData.start()
  await library.load()
  library.playtime = {}
})

describe('opening a game', () => {
  it('counts the time played', async () => {
    await launcher.start(okami(), HOME)
    vi.advanceTimersByTime(60 * 60 * 1000)
    launcher.back({ fromEmulator: true })
    expect(library.playtime['ps2/Okami (USA).chd']).toEqual({ seconds: 3600, plays: 1 })
  })

  it('going back while it gets ready cancels it: the emulator never opens', async () => {
    const saving = gate()
    shell.save = () => saving.wait
    const start = launcher.start(okami(), HOME)
    await vi.waitFor(() => expect(launcher.launching).not.toBeNull())
    expect(launcher.close()).toBe(true)
    saving.open()
    await start
    expect(shell.launched).toEqual([])
    expect(launcher.launching).toBeNull()
  })

  it('once the Xbox was asked to open it, B does not close it and the time still counts', async () => {
    await launcher.start(okami(), HOME)
    expect(launcher.close()).toBe(false)
    vi.advanceTimersByTime(60 * 60 * 1000)
    launcher.back({ fromEmulator: true })
    expect(library.playtime['ps2/Okami (USA).chd']?.seconds).toBe(3600)
  })

  it('if the emulator never shows up, B closes the screen after a moment', async () => {
    await launcher.start(okami(), HOME)
    vi.advanceTimersByTime(3000)
    expect(launcher.close()).toBe(true)
    expect(launcher.launching).toBeNull()
  })

  it('pressing A twice opens it once', async () => {
    await Promise.all([launcher.start(okami(), HOME), launcher.start(okami(), HOME)])
    expect(shell.launched).toHaveLength(1)
  })

  it('after cancelling one, another can be opened right away', async () => {
    const saving = gate()
    shell.save = () => saving.wait
    const first = launcher.start(okami(), HOME)
    await vi.waitFor(() => expect(launcher.launching).not.toBeNull())
    launcher.close()
    const second = launcher.start(ico(), HOME)
    saving.open()
    await Promise.all([first, second])
    expect(shell.launched).toHaveLength(1)
    expect(shell.launched[0]).toContain('Ico')
  })

  it('if it cannot be opened, it can be tried again', async () => {
    shell.launch = async () => {
      throw new Error('no')
    }
    await launcher.start(okami(), HOME)
    expect(launcher.launching).toBeNull()
    shell.launch = async () => {}
    await launcher.start(okami(), HOME)
    expect(shell.launched).toHaveLength(2)
  })
})
