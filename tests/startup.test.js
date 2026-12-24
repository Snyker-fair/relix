import { expect, it, vi } from 'vitest'

const shown = vi.hoisted(() => /** @type {string[][]} */ ([]))
vi.mock('../src/lib/ui/toasts.svelte.js', () => ({
  toasts: { queue: (/** @type {string[]} */ messages) => shown.push(messages) },
}))

const { showStartNotices } = await import('../src/lib/ui/startup.js')
const { library } = await import('../src/lib/ui/library.svelte.js')

it('a gamelist that could not be read goes first, within the two at most, and once', () => {
  library.gamelistErrors = { ps2: 'damaged' }
  showStartNotices()
  expect(shown[0][0]).toContain('ES-DE de PS2')
  expect(shown[0].length).toBeLessThanOrEqual(2)
  showStartNotices()
  expect(shown[1].join()).not.toContain('ES-DE de PS2')
})
