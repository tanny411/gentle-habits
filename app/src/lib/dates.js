// Dates are local calendar days as 'YYYY-MM-DD' strings.
// Do not use toISOString() for them, because it gives the UTC day and that can be a different day.

export function toDayStr(d) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDay(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function today() {
  return toDayStr(new Date())
}

export function addDays(str, n) {
  const d = parseDay(str)
  d.setDate(d.getDate() + n)
  return toDayStr(d)
}

// 0 is Sunday, 6 is Saturday.
export function weekday(str) {
  return parseDay(str).getDay()
}

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// Lists of week days start on Monday. The day numbers stay the same: 0 is Sunday.
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

// For example 'Mon Wed Sun'.
export function daysList(days = [], separator = ' ') {
  return WEEK_ORDER.filter((n) => days.includes(n))
    .map((n) => WEEKDAYS[n])
    .join(separator)
}

export function longLabel(str) {
  return parseDay(str).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
}

export function shortLabel(str) {
  return parseDay(str).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}

export function minutesNow() {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

export function timeToMinutes(hhmm) {
  const [h, m] = (hhmm || '00:00').split(':').map(Number)
  return h * 60 + m
}
