import { stepsDone, toggleStep } from './store.svelte.js'
import { celebrate } from './celebrate.svelte.js'
import { unlockAudio } from './sounds.js'

// One step timer at a time. It counts to a clock time (endsAt), so it stays correct when the page is in the background.
// When it ends, the step is checked and a bell plays.
export const timer = $state({ active: null, now: Date.now() })

let interval = null

export function startTimer(routine, step, day, seconds) {
  // The start is a click, so audio can be unlocked here for the bell at the end.
  unlockAudio()
  timer.active = { routineId: routine.id, stepId: step.id, day, name: step.name, total: seconds * 1000, endsAt: Date.now() + seconds * 1000, paused: false, left: 0 }
  timer.now = Date.now()
  clearInterval(interval)
  interval = setInterval(tick, 250)
}

export function remaining() {
  const a = timer.active
  if (!a) return 0
  return a.paused ? a.left : Math.max(0, a.endsAt - timer.now)
}

export function pauseTimer() {
  const a = timer.active
  if (!a || a.paused) return
  a.left = Math.max(0, a.endsAt - Date.now())
  a.paused = true
}

export function resumeTimer() {
  const a = timer.active
  if (!a || !a.paused) return
  a.endsAt = Date.now() + a.left
  a.paused = false
}

export function stopTimer() {
  timer.active = null
  clearInterval(interval)
}

export function isRunning(routineId, stepId, day) {
  const a = timer.active
  return !!a && a.routineId === routineId && a.stepId === stepId && a.day === day
}

function tick() {
  timer.now = Date.now()
  const a = timer.active
  if (!a) return stopTimer()
  if (!a.paused && timer.now >= a.endsAt) finish(a)
}

async function finish(a) {
  stopTimer()
  if (!stepsDone(a.routineId, a.day).has(a.stepId)) await toggleStep(a.routineId, a.stepId, a.day)
  celebrate('timer')
}

export function formatTime(ms) {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
