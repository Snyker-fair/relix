/**
 * Local storage of what you do in Relix (favorites, hidden games, playtime,
 * preferences...). On the Xbox, WebView2's localStorage lives in the
 * app's data; in the browser it may not be available, so
 * everything goes in try/catch and the app works the same without it.
 *
 * The SYNCED_KEYS keys are also backed up on the USB drive (E:\relix\data.json):
 * each time one changes, the time is noted and userData.svelte.js is told,
 * and it saves the file a few seconds later.
 */
import { SYNCED_KEYS } from '../core/userData.js'

const PREFIX = 'relix:'
const SYNCED = new Set(/** @type {readonly string[]} */ (SYNCED_KEYS))
/** When something that gets backed up last changed (ms) */
const SAVED_AT = 'dataSavedAt'
/** Which USB drive the data saved in the app belongs to */
const DRIVE = 'dataDrive'
/** The date (savedAt) of the last data.json the app wrote or read */
const SYNCED_AT = 'dataSyncedAt'

/** Each console's scanned files: by far the biggest key, and scanning makes it again */
export const SCANS_KEY = 'scans'

/**
 * What didn't fit in localStorage (or there's none), as JSON. Reading goes through
 * here first: that way the backup on the USB drive always has the latest, and never
 * the old value that stayed in localStorage.
 * @type {Map<string, string>}
 */
const unsaved = new Map()

/** @type {((key: string) => void) | null} */
let onSyncedChange = null
/** @type {Set<() => void>} */
const onReplacedFns = new Set()

/**
 * A saved value, or the fallback if there's none (or it can't be read). What was
 * saved could be anything (an older version, another Xbox), so the caller says
 * what type it expects (a JSDoc cast) and checks it.
 * @param {string} key @param {any} fallback @returns {any}
 */
export function load(key, fallback) {
  try {
    const raw = unsaved.get(key) ?? localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

/** @param {string} key @param {unknown} value */
export function save(key, value) {
  write(key, value)
  if (SYNCED.has(key)) {
    write(SAVED_AT, Date.now())
    onSyncedChange?.(key)
  }
}

/** @param {string} key @param {unknown} value */
function write(key, value) {
  const json = JSON.stringify(value)
  if (store(key, json)) return
  // Full: the scanned files make room for what can't be made again
  if (key !== SCANS_KEY && remove(SCANS_KEY) && store(key, json)) return
  unsaved.set(key, json)
}

/** @param {string} key @param {string} json @returns {boolean}  false if it didn't fit */
function store(key, json) {
  try {
    localStorage.setItem(PREFIX + key, json)
    unsaved.delete(key)
    return true
  } catch {
    return false
  }
}

/** @param {string} key @returns {boolean}  whether there was something to delete */
function remove(key) {
  unsaved.delete(key)
  try {
    const had = localStorage.getItem(PREFIX + key) !== null
    localStorage.removeItem(PREFIX + key)
    return had
  } catch {
    return false
  }
}

/** Reports when something that's backed up on the USB drive changes. @param {(key: string) => void} fn */
export function watchSynced(fn) {
  onSyncedChange = fn
}

/**
 * So a state reads its keys again when the data from the USB drive arrives
 * (at startup, or if the drive shows up later).
 * @param {() => void} fn
 */
export function onReplaced(fn) {
  onReplacedFns.add(fn)
}

/**
 * Changes several backed-up keys at once (renaming a game moves its data):
 * they're saved like any other change and every state reads them again.
 * @param {Record<string, unknown>} values  only the keys that change
 */
export function changeSynced(values) {
  const keys = Object.keys(values)
  if (keys.length === 0) return
  for (const key of keys) save(key, values[key])
  for (const fn of onReplacedFns) fn()
}

/** What gets backed up, as it's saved in the app */
export function readSynced() {
  /** @type {Record<string, unknown>} */
  const values = {}
  for (const key of SYNCED_KEYS) {
    const value = load(key, undefined)
    if (value !== undefined) values[key] = value
  }
  return values
}

/** The date, sync and USB drive of the data the app has */
export function localMeta() {
  return {
    savedAt: Number(load(SAVED_AT, 0)) || 0,
    synced: Number(load(SYNCED_AT, 0)) || 0,
    drive: String(load(DRIVE, '')),
  }
}

/** @param {string} drive */
export function setLocalDrive(drive) {
  write(DRIVE, drive)
}

/** The USB drive now has the data from this date. @param {number} savedAt */
export function markSynced(savedAt) {
  write(SYNCED_AT, savedAt)
}

/**
 * Replaces what the app has with the data from the USB drive and tells each state
 * to read it again.
 * @param {Record<string, unknown>} values
 * @param {number} savedAt
 * @param {string} drive
 */
export function replaceSynced(values, savedAt, drive) {
  for (const key of SYNCED_KEYS) {
    if (values[key] !== undefined) write(key, values[key])
    else remove(key)
  }
  write(SAVED_AT, savedAt)
  write(SYNCED_AT, savedAt)
  write(DRIVE, drive)
  for (const fn of onReplacedFns) fn()
}
