// What has already broken once, checked on the demo the way the Xbox uses it:
// with the controller (the keyboard: Enter = A, Escape = B, y = Y, x = X,
// f = right stick, m = Menu, q/e = LB/RB) and at 1920 × 1080.
import { expect, test } from '@playwright/test'

const DAY = 24 * 60 * 60 * 1000
/** The focus ring's width (app.css) */
const RING = 11
/** The most covers a list draws at once: the shelves on screen and one more at each end */
const MAX_DRAWN = 40
const SETTINGS = { onboarded: true, theme: 'light', language: 'es', screensaverMinutes: 0 }

/**
 * Opens the demo as if Relix had been used before: these saved keys (without the
 * "relix:" prefix) go in before it starts.
 * @param {import('@playwright/test').Page} page
 * @param {{ settings?: object, userData?: object, keys?: Record<string, unknown>, query?: string }} [options]
 */
async function open(page, { settings = SETTINGS, userData = {}, keys = {}, query = '' } = {}) {
  /** @type {string[]} */
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  // Only the demo itself: no covers or information from the internet
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort())
  const saved = {
    settings,
    'demo-userdata': { app: 'relix', version: 1, savedAt: '2026-10-01T12:00:00.000Z', settings, ...userData },
    // No "new in this version" notice
    newsSeen: '99.0.0',
    ...keys,
  }
  await page.addInitScript((values) => {
    // Only the first time: a reload keeps what the test did
    if (localStorage.getItem('relix:settings')) return
    for (const [key, value] of Object.entries(values)) localStorage.setItem(`relix:${key}`, JSON.stringify(value))
  }, saved)
  await page.goto(query)
  return errors
}

/** The home screen, once its tiles finished coming in @param {import('@playwright/test').Page} page */
async function home(page) {
  await expect(page.locator('.shelf .channel').first()).toBeVisible()
  await expect(page.locator('.channel.boot')).toHaveCount(0)
}

/** @param {import('@playwright/test').Page} page @param {string} key */
async function press(page, key, times = 1) {
  for (let i = 0; i < times; i++) {
    await page.keyboard.press(key)
    await page.waitForTimeout(80)
  }
}

/** @param {import('@playwright/test').Locator} locator */
const box = async (locator) => {
  const found = await locator.boundingBox()
  if (!found) throw new Error('not on screen')
  return found
}

test('opens without errors and the screen stays still', async ({ page }) => {
  const errors = await open(page)
  await home(page)
  await expect(page.locator('.shelf .channel').filter({ hasText: 'PS1' })).toBeVisible()
  expect(await page.locator('.stage').evaluate((el) => [el.scrollLeft, el.scrollTop])).toEqual([0, 0])
  expect(errors).toEqual([])
})

test('Y on Continue playing: the menu stays against the right edge and the screen does not move', async ({ page }) => {
  const now = Date.now()
  const errors = await open(page, {
    userData: {
      recent: ['ps2/Okami (USA).chd', 'gc/F-Zero GX (USA).rvz'],
      lastPlayed: { 'ps2/Okami (USA).chd': now - DAY, 'gc/F-Zero GX (USA).rvz': now - 2 * DAY },
      playtime: { 'ps2/Okami (USA).chd': { seconds: 7200, plays: 3 } },
    },
  })
  await home(page)
  await expect(page.locator('.recent-item')).toHaveCount(2)
  await press(page, 'ArrowDown')
  await expect(page.locator('.recent-item.focused')).toHaveCount(1)
  await press(page, 'y')
  const sheet = page.locator('aside.sheet')
  await expect(sheet).toBeVisible()
  await page.waitForTimeout(500) // its entrance
  const { x, width } = await box(sheet)
  expect(Math.round(x + width)).toBe(1920)
  expect(await page.locator('.stage').evaluate((el) => [el.scrollLeft, el.scrollTop])).toEqual([0, 0])
  await press(page, 'Escape')
  await expect(sheet).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a console with 1,000 games only draws the rows on screen', async ({ page }) => {
  const files = Array.from({ length: 1000 }, (_, i) => `${String.fromCharCode(65 + Math.floor((i * 26) / 1000))} juego ${String(i).padStart(4, '0')} (USA).chd`)
  const errors = await open(page, {
    keys: { scans: { driveId: 'demo', systems: { psx: { folder: 'psx', files, scannedAt: Date.now() } } } },
  })
  await home(page)
  await press(page, 'Enter')
  const cells = page.locator('.grid-window .cell')
  await expect(cells.first()).toBeVisible()
  await expect(page.locator('.position')).toContainText('1000')
  expect(await cells.count()).toBeLessThanOrEqual(MAX_DRAWN)

  await press(page, 'ArrowDown', 40)
  await page.waitForTimeout(400)
  expect(await cells.count()).toBeLessThanOrEqual(MAX_DRAWN)
  const focused = await box(page.locator('.cell.focused'))
  const grid = await box(page.locator('.grid-window'))
  expect(focused.y).toBeGreaterThanOrEqual(grid.y - 1)
  expect(focused.y).toBeLessThan(1080)
  // The letters on the side follow the list, and RT goes to the next one
  const letter = page.locator('.rail .now')
  const before = await letter.textContent()
  await press(page, 'c')
  await expect(letter).not.toHaveText(String(before))
  expect(errors).toEqual([])
})

test('the game sheet opens and closes with the right stick', async ({ page }) => {
  const errors = await open(page)
  await home(page)
  await press(page, 'Enter')
  await expect(page.locator('.cell.focused')).toBeVisible()
  await press(page, 'f')
  await expect(page.locator('.cover-area')).toBeVisible()
  await press(page, 'f')
  await expect(page.locator('.cover-area')).toHaveCount(0)
  await expect(page.locator('.cell.focused')).toBeVisible()
  expect(errors).toEqual([])
})

test('Options › Consoles: the console being moved keeps its whole ring inside the list', async ({ page }) => {
  const errors = await open(page)
  await home(page)
  await press(page, 'm')
  await expect(page.locator('.tab.active')).toHaveText(/Biblioteca/)
  await press(page, 'e')
  await expect(page.locator('.tab.active')).toHaveText(/Consolas/)
  await press(page, 'x')
  const moving = page.locator('.row.moving')
  await expect(moving).toBeVisible()
  const row = await box(moving)
  const list = await box(page.locator('.rows-window'))
  // The ring (11 px) is drawn outside the row: the list has to leave room for it on both sides
  expect(row.x - list.x).toBeGreaterThanOrEqual(RING)
  expect(list.x + list.width - (row.x + row.width)).toBeGreaterThanOrEqual(RING)
  await press(page, 'Escape')
  await expect(moving).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Options: ← goes to the list of sections, ↑ ↓ change it and → comes back to the rows', async ({ page }) => {
  const errors = await open(page)
  await home(page)
  await press(page, 'm')
  const row = page.locator('.rows .row.focused')
  const tab = page.locator('.side .tab.focused')
  await expect(row).toHaveCount(1)
  await expect(tab).toHaveCount(0)
  await press(page, 'ArrowLeft')
  await expect(tab).toHaveText(/Biblioteca/)
  await expect(row).toHaveCount(0)
  await press(page, 'ArrowDown', 4)
  await expect(tab).toHaveText(/Preferencias/)
  await press(page, 'ArrowRight')
  await expect(row).toContainText('Idioma')
  await expect(tab).toHaveCount(0)
  // The ones to read have no rows: the focus is on the list, and going up from there stays on it
  await press(page, 'e', 2)
  await expect(tab).toHaveText(/Acerca de/)
  await press(page, 'ArrowUp', 2)
  await expect(tab).toHaveText(/Preferencias/)
  await expect(row).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Options › Your time and About fit above the button bar', async ({ page }) => {
  const now = Date.now()
  const errors = await open(page, {
    userData: {
      playtime: { 'ps2/Okami (USA).chd': { seconds: 40000, plays: 9 }, 'gc/F-Zero GX (USA).rvz': { seconds: 9000, plays: 4 } },
      lastPlayed: { 'ps2/Okami (USA).chd': now - DAY, 'gc/F-Zero GX (USA).rvz': now - 3 * DAY },
    },
  })
  await home(page)
  await press(page, 'm')
  const hints = await box(page.locator('nav.hints'))
  for (const { presses, name, section, last } of [
    { presses: 5, name: /Tu tiempo/, section: '.time', last: '.time .top li span' },
    { presses: 1, name: /Acerca de/, section: '.about[aria-label]', last: '.about[aria-label] footer' },
  ]) {
    await press(page, 'e', presses)
    await expect(page.locator('.tab.active')).toHaveText(name)
    const { y, height } = await box(page.locator(last).last())
    expect(y + height).toBeLessThanOrEqual(hints.y)
    // nothing pushed what's below out of its place: every block comes after the one before
    const blocks = await Promise.all((await page.locator(`${section} > *`).all()).map(box))
    for (const [i, block] of blocks.entries()) if (i > 0) expect(block.y).toBeGreaterThanOrEqual(blocks[i - 1].y + blocks[i - 1].height - 1)
  }
  expect(errors).toEqual([])
})

test('as Game, the welcome says how to change it to App, step by step', async ({ page }) => {
  const settings = { theme: 'light', language: 'es', screensaverMinutes: 0 }
  const errors = await open(page, { settings, query: '?apptype=game' })
  await expect(page.locator('h1')).toHaveText('¡Hola!')
  await press(page, 'Enter')
  // the first piece is on the shelf, and it's the first of five steps
  await expect(page.locator('.pieces li.done')).toHaveCount(1)
  await expect(page.locator('.wall .board')).toHaveText('Paso 1 de 5')
  await expect(page.locator('.steps li')).toHaveCount(5)
  await expect(page.locator('.steps')).toContainText('App')
  expect(errors).toEqual([])
})

test('the diagnostic log says where to report a problem, without codes to scan', async ({ page }) => {
  const errors = await open(page)
  await home(page)
  await press(page, 'm')
  await press(page, 'e', 2)
  await expect(page.locator('.tab.active')).toHaveText(/Revisión/)
  // The last rows: the log, then the welcome tour
  await press(page, 'ArrowDown', 40)
  await press(page, 'ArrowUp')
  await expect(page.locator('.row.focused')).toContainText('Registro de diagnóstico')
  await press(page, 'Enter')
  await expect(page.locator('.panel header')).toContainText('github.com/Snyker-fair/relix/issues')
  await expect(page.locator('svg[aria-label^="Código QR"]')).toHaveCount(0)
  await press(page, 'Escape')
  await expect(page.locator('.panel')).toHaveCount(0)
  expect(errors).toEqual([])
})

/** The console's saved list, so opening doesn't scan it @param {Record<string, string[]>} files */
const scans = (files) => ({
  driveId: 'demo',
  systems: Object.fromEntries(Object.entries(files).map(([id, list]) => [id, { folder: id, files: list, scannedAt: Date.now() }])),
})
const CONSOLES = ['psx', 'ps2', 'psp', 'snes', 'n64', 'gba', 'gc', 'wiiu', 'n3ds', 'megadrive', 'dreamcast', 'xbox360']
const NOTHING_PLAYED = { recent: [], lastPlayed: {}, playtime: {}, playDays: {} }

test('names with a macron use the same font in every weight (Ōkami)', async ({ page }) => {
  const errors = await open(page)
  await home(page)
  // If the font didn't have the letter, it would come from the fallback, and the two are as wide as each fallback
  const widths = await page.evaluate(async () => {
    /** @type {Record<string, number[]>} */
    const found = {}
    for (const [family, weights] of /** @type {Array<[string, number[]]>} */ ([['Baloo 2', [700, 800]], ['Nunito', [400, 700]]])) {
      for (const weight of weights) {
        await document.fonts.load(`${weight} 80px "${family}"`, 'Ō')
        found[`${family} ${weight}`] = ['monospace', 'serif'].map((fallback) => {
          const probe = document.createElement('span')
          probe.style.cssText = `position:absolute;font:${weight} 80px "${family}",${fallback}`
          probe.textContent = 'ŌŁŠ'
          document.body.append(probe)
          const { width } = probe.getBoundingClientRect()
          probe.remove()
          return width
        })
      }
    }
    return found
  })
  for (const [font, [a, b]] of Object.entries(widths)) expect(a, font).toBeCloseTo(b, 1)
  expect(errors).toEqual([])
})

test('the die gets its focus ring like the consoles', async ({ page }) => {
  await open(page)
  await home(page)
  await press(page, 'ArrowRight', 18)
  await press(page, 'ArrowLeft')
  const die = page.locator('.tile.dice.focused')
  await expect(die).toBeVisible()
  await page.waitForTimeout(400)
  expect(await die.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(/0px 0px 0px 13px/)
})

test('without games, the home screen opens on what to do first', async ({ page }) => {
  const errors = await open(page, {
    userData: NOTHING_PLAYED,
    keys: { scans: scans(Object.fromEntries(CONSOLES.map((id) => [id, []]))) },
  })
  await expect(page.locator('.hero h1')).toHaveText('Aún no hay juegos')
  await expect(page.locator('.tile.dice')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a long name without spaces stays inside its panel', async ({ page }) => {
  await open(page, { keys: { scans: scans({ psx: ['Supercalifragilisticoespialidoso_sin_ningun_espacio_en_el_nombre.chd'] }) } })
  await home(page)
  await press(page, 'Enter')
  const panel = await box(page.locator('.detail'))
  const name = page.locator('.detail h1')
  await expect(name).toContainText('Supercali')
  // the text itself, not its box: a word can run out of it
  const right = await name.evaluate((el) => {
    const range = document.createRange()
    range.selectNodeContents(el)
    return range.getBoundingClientRect().right
  })
  expect(right).toBeLessThanOrEqual(panel.x + panel.width)
})

test('the game menu shows all its options at once, also sorting and filtering', async ({ page }) => {
  await open(page)
  await home(page)
  await press(page, 'Enter')
  await expect(page.locator('.cell.focused')).toBeVisible()
  await press(page, 'y')
  const list = page.locator('aside.sheet .items')
  await expect(list).toContainText('Filtrar')
  expect(await list.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0)
})

test('coming back from what a game opens, the focus is still on that game', async ({ page }) => {
  await open(page)
  await home(page)
  await press(page, 'Enter')
  await press(page, 'ArrowDown')
  await press(page, 'ArrowRight', 2)
  await page.waitForTimeout(300)
  const name = page.locator('.detail h1')
  const game = await name.textContent()
  expect(game).toBeTruthy()

  /** @param {string} option  in the game menu */
  const choose = async (option) => {
    await press(page, 'y')
    const focused = page.locator('aside.sheet .item.focused')
    for (let i = 0; i < 12 && !(await focused.textContent())?.includes(option); i++) await press(page, 'ArrowDown')
    await press(page, 'Enter')
    await expect(page.locator('.title-pill')).toBeVisible()
    await press(page, 'Escape')
    await expect(name).toHaveText(String(game))
  }
  await choose('Cambiar portada')
  await choose('Renombrar archivo')
  // and from Options and the search
  await press(page, 'm')
  await expect(page.locator('.rows-window')).toBeVisible()
  await press(page, 'Escape')
  await expect(name).toHaveText(String(game))
  await press(page, 'v')
  await expect(page.locator('.keyboard')).toBeVisible()
  await press(page, 'Escape')
  await expect(name).toHaveText(String(game))
})

test('the search counts every result, draws the ones on screen and opens their sheet', async ({ page }) => {
  const files = Array.from({ length: 300 }, (_, i) => `Mundo ${String(i).padStart(3, '0')} (USA).chd`)
  await open(page, { keys: { scans: scans({ psx: files }) } })
  await home(page)
  await press(page, 'v')
  await expect(page.locator('.keyboard')).toBeVisible()
  for (const letter of ['M', 'U', 'N']) await page.locator('.keyboard button', { hasText: new RegExp(`^${letter}$`) }).click()
  await expect(page.locator('.top h2')).toHaveText('300 resultados')
  const cells = page.locator('.results .cell')
  expect(await cells.count()).toBeLessThanOrEqual(MAX_DRAWN)
  // to the results, some rows down
  await press(page, 'ArrowRight', 9)
  await press(page, 'ArrowDown', 6)
  const focused = page.locator('.results .cell.focused .name')
  const game = await focused.textContent()
  await press(page, 'f')
  await expect(page.locator('.cover-area')).toBeVisible()
  await press(page, 'Escape')
  await expect(focused).toHaveText(String(game))
})

test("the welcome's main button doesn't cover the steps", async ({ page }) => {
  const settings = { theme: 'light', language: 'es', screensaverMinutes: 0 }
  await open(page, { settings })
  await expect(page.locator('.cards .card')).toHaveCount(5)
  await page.waitForTimeout(600) // its entrance
  const last = await box(page.locator('.cards .card').last())
  const main = await box(page.locator('.primary'))
  expect(main.y - RING).toBeGreaterThanOrEqual(last.y + last.height)
})
