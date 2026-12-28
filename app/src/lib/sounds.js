// Short sounds made with the Web Audio API. They need no sound files, so they work offline.
let ctx = null

// Browsers start audio only after a click. Call this from a click handler, so that later sounds can play.
export function unlockAudio() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch {
    ctx = null
  }
  return ctx
}

function tone(freq, start, length, { type = 'sine', gain = 0.12, slideTo = null } = {}) {
  const c = unlockAudio()
  if (!c) return
  const t = c.currentTime + start
  const osc = c.createOscillator()
  const amp = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length * 0.8)
  amp.gain.setValueAtTime(0.0001, t)
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.015)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(amp).connect(c.destination)
  osc.start(t)
  osc.stop(t + length + 0.05)
}

const SMALL = [
  // Chime: three rising notes.
  () => [523.25, 659.25, 783.99].forEach((f, i) => tone(f, i * 0.08, 0.5)),
  // Marimba: short, soft notes.
  () => [392, 523.25, 659.25].forEach((f, i) => tone(f, i * 0.07, 0.25, { type: 'triangle', gain: 0.16 })),
  // Bubbles: two quick upward slides.
  () => [0, 0.12].forEach((s) => tone(320, s, 0.18, { slideTo: 900, gain: 0.1 })),
  // Sparkle: high, quick notes.
  () => [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, i * 0.05, 0.25, { gain: 0.06 })),
  // Soft bell: one note with an overtone.
  () => {
    tone(880, 0, 1.0, { gain: 0.1 })
    tone(1320, 0, 0.7, { gain: 0.04 })
  },
]

const BIG = [
  // A rising run that ends on a chord.
  () => {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.45))
    ;[523.25, 659.25, 783.99].forEach((f) => tone(f, 0.4, 1.1, { gain: 0.07 }))
  },
  // Two marimba runs.
  () => [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => tone(f, i * 0.07, 0.35, { type: 'triangle', gain: 0.15 })),
  // Bubbles, then a bell.
  () => {
    ;[0, 0.1, 0.2].forEach((s) => tone(300 + s * 400, s, 0.18, { slideTo: 1000, gain: 0.08 }))
    tone(1046.5, 0.35, 1.0, { gain: 0.09 })
  },
]

let last = -1
function pick(list) {
  // The same sound does not play twice in a row.
  let i = Math.floor(Math.random() * list.length)
  if (list.length > 1 && i === last) i = (i + 1) % list.length
  last = i
  return list[i]
}

export function playSmall() {
  pick(SMALL)()
}

export function playBig() {
  pick(BIG)()
}

// The sound at the end of a step timer. It is always the same, so that it is easy to know.
export function playTimerEnd() {
  ;[0, 0.35, 0.7].forEach((s) => {
    tone(880, s, 0.6, { gain: 0.12 })
    tone(1320, s, 0.4, { gain: 0.05 })
  })
}

// The sound for a new streak freeze: high, soft notes that fall like ice crystals, then a bright bell.
export function playFreeze() {
  ;[2093, 1760, 1568, 1318.5, 1174.7].forEach((f, i) => tone(f, i * 0.06, 0.35, { type: 'triangle', gain: 0.06 }))
  tone(1568, 0.4, 1.2, { gain: 0.08 })
  tone(2349.3, 0.4, 0.9, { gain: 0.03 })
}
