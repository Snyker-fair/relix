/**
 * The boxes the games came in, as they stand on Relix's shelves: each one whole,
 * with its console's shape and, next to another console's, at its real size (a
 * Super Nintendo box is wide and low; a PS2 case, tall).
 */

/** A DVD case (PS2, GameCube, Wii U, Xbox 360): the tallest box, and the shape most consoles share */
export const CASE_ASPECT = 0.71

/**
 * @typedef {{ coverAspect: number, boxHeight: number }} BoxShape  (platforms.js)
 *   coverAspect: width / height; boxHeight: how tall it is next to a DVD case (1)
 * @typedef {{ w: number, h: number }} Size
 */

/**
 * The biggest box of a shape that fits in a space.
 * @param {number} aspect  width / height
 * @param {number} width
 * @param {number} [height]  without it, only the width counts
 * @returns {Size}
 */
export function fitBox(aspect, width, height) {
  if (height !== undefined && width / height > aspect) return { w: Math.round(height * aspect), h: Math.round(height) }
  return { w: Math.round(width), h: Math.round(width / aspect) }
}

/** Boxes lower than a DVD case don't grow to its height: they'd look like posters */
const SHORT_BOX = 0.8
/** Shrinking them more than this to fit one more isn't worth it */
const MIN_SCALE = 0.82

/**
 * How many boxes fit side by side on a board, and how big: as many as possible
 * without shrinking them much, all to the same scale.
 * @param {BoxShape[]} shapes  in order; the ones left over don't go
 * @param {{ width: number, height: number, gap: number, min?: number, max?: number }} space
 *   min: at least these many, even if they have to be smaller
 * @returns {Size[]}
 */
export function standBoxes(shapes, { width, height, gap, min = 3, max = 5 }) {
  for (let n = Math.min(max, shapes.length); n > 0; n--) {
    const some = shapes.slice(0, n)
    const unit = Math.min(height / Math.max(...some.map((s) => s.boxHeight)), height / SHORT_BOX)
    const total = some.reduce((sum, s) => sum + unit * s.boxHeight * s.coverAspect, 0)
    const scale = Math.min(1, (width - gap * (n - 1)) / total)
    if (scale < MIN_SCALE && n > Math.min(min, shapes.length)) continue
    return some.map((s) => {
      const h = unit * s.boxHeight * scale
      return { w: Math.round(h * s.coverAspect), h: Math.round(h) }
    })
  }
  return []
}

/** The band with the console's color over each box, in a list with games from several */
export const BAND_HEIGHT = 34

/**
 * The library's shelves: how many boxes go on each and how big. Inside a console
 * they're all the same shape; with several consoles together (Favorites, a
 * collection), all the tiles are the same size and each box is whole inside its own.
 * @param {number | null} aspect  the console's box, or null with several consoles
 * @param {number} width  the shelf's width
 * @returns {{ columns: number, gap: number, w: number, h: number, tile: boolean }}
 */
export function shelfGrid(aspect, width) {
  // The narrower the box, the more fit: tall ones (PSP) six, landscape ones (SNES, N64) four
  const columns = aspect === null ? 5 : aspect > 1.2 ? 4 : aspect < 0.65 ? 6 : 5
  const gap = 34
  const w = Math.floor((width - gap * (columns - 1)) / columns)
  const h = aspect === null ? Math.round(w / CASE_ASPECT) + BAND_HEIGHT : Math.round(w / aspect)
  return { columns, gap, w, h, tile: aspect === null }
}
