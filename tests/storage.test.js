import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { load, readSynced, save, SCANS_KEY } from '../src/lib/ui/storage.js'

/** The most characters localStorage takes in each test */
let room = Infinity

beforeEach(() => {
  room = Infinity
  localStorage.clear()
  const real = Storage.prototype.setItem
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (key, value) {
    let used = 0
    for (let i = 0; i < this.length; i++) {
      const other = /** @type {string} */ (this.key(i))
      if (other !== key) used += other.length + (this.getItem(other)?.length ?? 0)
    }
    if (used + key.length + value.length > room) throw new DOMException('full', 'QuotaExceededError')
    real.call(this, key, value)
  })
})
afterEach(() => vi.restoreAllMocks())

describe('when the storage is full', () => {
  it('the scanned files make room for your data', () => {
    save('favorites', { a: true })
    save(SCANS_KEY, 'x'.repeat(1000))
    room = 1200
    save('playtime', { a: { seconds: 60, plays: 1 }, b: 'y'.repeat(300) })
    expect(load(SCANS_KEY, null)).toBeNull()
    expect(localStorage.getItem('relix:playtime')).toContain('"seconds":60')
    expect(load('favorites', null)).toEqual({ a: true })
  })

  it('what does not fit still goes to the backup on the USB drive', () => {
    save('favorites', { a: true })
    room = 0
    save('favorites', { a: true, b: true })
    expect(load('favorites', null)).toEqual({ a: true, b: true })
    expect(readSynced().favorites).toEqual({ a: true, b: true })
  })

  it('once there is room again, it is saved for good', () => {
    room = 0
    save('favorites', { a: true })
    room = Infinity
    save('favorites', { c: true })
    expect(localStorage.getItem('relix:favorites')).toBe('{"c":true}')
    expect(load('favorites', null)).toEqual({ c: true })
  })
})
