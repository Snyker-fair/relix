import { describe, expect, it } from 'vitest'
import { BAND_HEIGHT, CASE_ASPECT, fitBox, shelfGrid, standBoxes } from '../src/lib/core/boxes.js'
import { getPlatform, PLATFORMS } from '../src/lib/core/platforms.js'

const shape = (/** @type {string} */ id) => /** @type {import('../src/lib/core/platforms.js').Platform} */ (getPlatform(id))

describe('fitBox', () => {
  it('fills the width or the height, whichever runs out first, and keeps the shape', () => {
    expect(fitBox(0.5, 100, 100)).toEqual({ w: 50, h: 100 })
    expect(fitBox(2, 100, 100)).toEqual({ w: 100, h: 50 })
    expect(fitBox(0.5, 100)).toEqual({ w: 100, h: 200 })
  })
})

describe('standBoxes', () => {
  const SPACE = { width: 860, height: 300, gap: 20 }
  /** @param {Array<{ w: number }>} sizes */
  const total = (sizes) => sizes.reduce((sum, s) => sum + s.w, 0) + SPACE.gap * (sizes.length - 1)

  it('never goes past the space, whatever the consoles are', () => {
    for (const a of PLATFORMS) {
      for (const b of PLATFORMS) {
        const sizes = standBoxes([a, b, a, b, a], SPACE)
        expect(sizes.length, `${a.id} ${b.id}`).toBeGreaterThanOrEqual(3)
        expect(total(sizes), `${a.id} ${b.id}`).toBeLessThanOrEqual(SPACE.width + sizes.length)
        for (const s of sizes) expect(s.h).toBeLessThanOrEqual(SPACE.height)
      }
    }
  })

  it('keeps the real sizes: next to a PS2 case, a Super Nintendo box is wider and lower', () => {
    const [ps2, snes] = standBoxes([shape('ps2'), shape('snes')], SPACE)
    expect(snes.h).toBeLessThan(ps2.h)
    expect(snes.w).toBeGreaterThan(ps2.w)
    expect(snes.w / snes.h).toBeCloseTo(shape('snes').coverAspect, 1)
  })

  it('alone, a low box does not grow to the height of a tall one', () => {
    const [snes] = standBoxes([shape('snes')], SPACE)
    expect(snes.h).toBeLessThan(SPACE.height)
  })

  it('leaves out the boxes that would make the others tiny, but never fewer than the minimum', () => {
    const landscape = Array.from({ length: 5 }, () => shape('snes'))
    expect(standBoxes(landscape, SPACE).length).toBeLessThan(5)
    expect(standBoxes(landscape, { ...SPACE, min: 5 })).toHaveLength(5)
    expect(standBoxes([], SPACE)).toEqual([])
  })
})

describe('shelfGrid', () => {
  it('fits its columns in the shelf, with room for the focus ring between them', () => {
    for (const aspect of [null, ...PLATFORMS.map((p) => p.coverAspect)]) {
      const { columns, gap, w } = shelfGrid(aspect, 996)
      expect(columns * w + gap * (columns - 1)).toBeLessThanOrEqual(996)
      expect(gap).toBeGreaterThanOrEqual(34)
    }
  })

  it("inside a console, every box has the console's shape", () => {
    for (const p of PLATFORMS) {
      const { w, h, tile } = shelfGrid(p.coverAspect, 996)
      expect(w / h, p.id).toBeCloseTo(p.coverAspect, 1)
      expect(tile).toBe(false)
    }
  })

  it('with several consoles, a tile fits a whole case under its band', () => {
    const { w, h, tile } = shelfGrid(null, 996)
    expect(tile).toBe(true)
    expect(h - BAND_HEIGHT).toBe(Math.round(w / CASE_ASPECT))
  })
})
