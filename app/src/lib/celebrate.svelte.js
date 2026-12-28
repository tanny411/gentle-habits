import { settings } from './settings.svelte.js'
import { playSmall, playBig, playTimerEnd, playFreeze } from './sounds.js'

// A short celebration: emojis that float up the screen, and a sound.
// kind is 'small' (one habit), 'big' (a whole time of day) or 'timer' (a step timer ended).
const EMOJI_SETS = [
  ['🌿', '🍃', '🌱', '✨'],
  ['🎉', '✨', '⭐', '💫'],
  ['🌸', '🌼', '🌷', '🦋'],
  ['💧', '🫧', '💙', '✨'],
  ['🌈', '☀️', '⭐', '🌟'],
  ['🍀', '🌿', '💚', '✨'],
  ['🎈', '🎊', '💛', '✨'],
]

export const bursts = $state([])

let lastSet = -1
let nextId = 1

const rand = (a, b) => a + Math.random() * (b - a)

// silent leaves out the sound, so that it does not play over another sound at the same moment.
export function celebrate(kind = 'small', { silent = false } = {}) {
  if (settings.sounds && !silent) {
    if (kind === 'big') playBig()
    else if (kind === 'timer') playTimerEnd()
    else playSmall()
  }
  if (!settings.animations) return

  let setIndex = Math.floor(Math.random() * EMOJI_SETS.length)
  if (setIndex === lastSet) setIndex = (setIndex + 1) % EMOJI_SETS.length
  lastSet = setIndex
  const set = EMOJI_SETS[setIndex]
  const count = kind === 'big' ? 32 : kind === 'timer' ? 8 : 14
  const wide = kind === 'big'

  const particles = Array.from({ length: count }, () => ({
    emoji: set[Math.floor(Math.random() * set.length)],
    x: wide ? rand(5, 95) : rand(30, 70),
    dx: rand(-18, 18),
    rise: rand(45, 85),
    rot: rand(-200, 200),
    size: rand(1.3, wide ? 2.6 : 2.1),
    delay: rand(0, wide ? 400 : 200),
    time: rand(1100, 1900),
  }))
  const id = nextId++
  bursts.push({ id, particles })
  setTimeout(() => {
    const i = bursts.findIndex((b) => b.id === id)
    if (i >= 0) bursts.splice(i, 1)
  }, 2600)
}

// A large ice cube with a message, for a habit that has just earned a streak freeze.
// The message also shows without animations, because it tells the person something new.
// habits is a list of { name, streak }.
export const freezeNews = $state({ habits: [], id: 0 })
let freezeTimer = null

export function celebrateFreeze(habits) {
  if (settings.sounds) playFreeze()
  freezeNews.habits = habits
  freezeNews.id++
  clearTimeout(freezeTimer)
  freezeTimer = setTimeout(() => (freezeNews.habits = []), 4200)
}

export function closeFreezeNews() {
  clearTimeout(freezeTimer)
  freezeNews.habits = []
}
