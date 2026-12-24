import { db, getMeta, setMeta } from './db.js'
import { today } from './dates.js'
import { withStepIds } from './logic.js'

// Starter records have fixed IDs and updatedAt 0.
// Both devices create the same starter records. Therefore an import does not make copies of them,
// and any edit that you make on a device is newer than the starter record.
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]

const categories = [
  { id: 'cat-body', name: 'Physical health', emoji: '🌿', color: 'sage' },
  { id: 'cat-mind', name: 'Mental health', emoji: '🌙', color: 'lavender' },
  { id: 'cat-prayer', name: 'Prayer', emoji: '🕊️', color: 'sky' },
  { id: 'cat-hygiene', name: 'Hygiene', emoji: '🫧', color: 'rose' },
  { id: 'cat-growth', name: 'Growth', emoji: '🌱', color: 'sand' },
]

const groups = [
  { id: 'grp-morning', name: 'Morning', emoji: '🌅', start: '06:00', order: 1 },
  { id: 'grp-noon', name: 'Noon', emoji: '☀️', start: '12:00', order: 2 },
  { id: 'grp-evening', name: 'Evening', emoji: '🌇', start: '17:00', order: 3 },
  { id: 'grp-night', name: 'Night', emoji: '🌙', start: '21:00', order: 4 },
]

const habit = (id, name, groupId, categoryId, order, backups = []) => ({
  id, name, groupIds: [groupId], categoryId, order, backups, days: ALL_DAYS,
})

const habits = [
  habit('hab-water', 'Drink a glass of water', 'grp-morning', 'cat-body', 1),
  habit('hab-am-hygiene', 'Brush teeth and wash face', 'grp-morning', 'cat-hygiene', 2),
  habit('hab-am-prayer', 'Morning prayer', 'grp-morning', 'cat-prayer', 3),
  habit('hab-exercise', 'Exercise', 'grp-noon', 'cat-body', 1, ['30 minute walk']),
  habit('hab-noon-prayer', 'Midday prayer', 'grp-noon', 'cat-prayer', 2),
  habit('hab-outside', 'Go out somewhere', 'grp-evening', 'cat-growth', 1, ['Quick walk around the block']),
  habit('hab-meditate', 'Meditate 10 minutes', 'grp-evening', 'cat-mind', 2, ['Three slow breaths']),
  habit('hab-read', 'Read a book', 'grp-evening', 'cat-growth', 3, ['Read one page']),
  habit('hab-pm-hygiene', 'Night skincare and brush teeth', 'grp-night', 'cat-hygiene', 1),
  habit('hab-pm-prayer', 'Night prayer', 'grp-night', 'cat-prayer', 2),
  habit('hab-plan', 'Look at tomorrow', 'grp-night', 'cat-mind', 3, ['Pick one thing for tomorrow']),
]

const routines = [
  {
    id: 'rtn-legs', name: 'Leg day', habitId: 'hab-exercise', days: [3], order: 1,
    steps: [{ name: 'Squats', detail: '3 × 10' }, { name: 'Lunges', detail: '3 × 10 each leg' }],
  },
  {
    id: 'rtn-upper', name: 'Upper body', habitId: 'hab-exercise', days: [6], order: 2,
    steps: [{ name: 'Push-ups', detail: '3 × 8' }, { name: 'Rows', detail: '3 × 10' }],
  },
  {
    id: 'rtn-stretch', name: 'Stretches', habitId: 'hab-exercise', days: [0], order: 3,
    steps: [{ name: 'Hamstring stretch', detail: '1 minute' }, { name: 'Cat-cow', detail: '1 minute' }],
  },
]

export async function seedIfEmpty() {
  if (await getMeta('seeded')) return
  const stamp = (r) => ({ ...r, updatedAt: 0, createdOn: r.createdOn ?? today() })
  await db.transaction('rw', db.categories, db.groups, db.habits, db.routines, db.meta, async () => {
    await db.categories.bulkPut(categories.map(stamp))
    await db.groups.bulkPut(groups.map(stamp))
    await db.habits.bulkPut(habits.map(stamp))
    await db.routines.bulkPut(routines.map((r) => stamp(withStepIds(r))))
    await setMeta('seeded', true)
  })
}
