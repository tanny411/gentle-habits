// The five mood levels of a mood habit, from low to high. A check-in saves the value.
export const MOODS = [
  { value: 1, face: '😞', label: 'Awful' },
  { value: 2, face: '🙁', label: 'Low' },
  { value: 3, face: '😐', label: 'Okay' },
  { value: 4, face: '🙂', label: 'Good' },
  { value: 5, face: '😄', label: 'Great' },
]

export function moodOf(value) {
  return MOODS.find((m) => m.value === value) ?? null
}
