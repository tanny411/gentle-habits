// The day details pop-up. It shows one habit, or a list of habits (a group square), on one day.
export const dayDetail = $state({ open: false, day: null, habitIds: [], title: '' })

export function openDayDetail(day, habitIds, title = '') {
  dayDetail.day = day
  dayDetail.habitIds = habitIds
  dayDetail.title = title
  dayDetail.open = true
}

export function closeDayDetail() {
  dayDetail.open = false
}
