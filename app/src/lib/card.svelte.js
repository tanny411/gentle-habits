// The habit card pop-up. Any page can open it with openCard().
export const card = $state({ habitId: null, day: null })

export function openCard(habitId, day) {
  card.habitId = habitId
  card.day = day
}

export function closeCard() {
  card.habitId = null
}
