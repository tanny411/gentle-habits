// Settings for this device only, for example sound on the laptop and no sound on the phone.
// They are kept in the browser and are not in the data file.
const KEY = 'settings'

function prefersLessMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

function oldOneAtATime() {
  try {
    return JSON.parse(localStorage.getItem('oneAtATime')) ?? true
  } catch {
    return true
  }
}

function load() {
  const defaults = { animations: !prefersLessMotion(), sounds: true, anytimeEverywhere: false, oneAtATime: oldOneAtATime(), showPictures: false }
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY)) }
  } catch {
    return defaults
  }
}

export const settings = $state(load())

export function setSetting(name, value) {
  settings[name] = value
  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {}
}
