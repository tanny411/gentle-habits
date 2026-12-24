// The "plan tomorrow" pop-up. plannedFor and dismissedFor stop the evening reminder for that day.
// They are kept in this browser only.
function read(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {}
}

export const plan = $state({ open: false, plannedFor: read('plannedFor'), dismissedFor: read('planDismissedFor') })

export function openPlan() {
  plan.open = true
}

export function closePlan() {
  plan.open = false
}

export function markPlanned(day) {
  plan.plannedFor = day
  write('plannedFor', day)
}

export function dismissPlan(day) {
  plan.dismissedFor = day
  write('planDismissedFor', day)
}
