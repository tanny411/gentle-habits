import { db, newId, getMeta, setMeta } from './db.js'
import { addDays, weekday } from './dates.js'
import { checkinId, ALL, withStepIds, stepLogId } from './logic.js'
import { dataUrlToBlob } from './images.js'

// Made-up history for demo mode. The numbers give a pattern to look at on the Progress page:
// evenings and Thursdays are harder, and reading seldom gets done.
const DAYS = 90

// Chance that a habit is done, and chance that the backup is done when the habit is not.
const CHANCE = {
  'hab-water': [0.9, 0],
  'hab-am-hygiene': [0.95, 0],
  'hab-am-prayer': [0.8, 0],
  'hab-exercise': [0.55, 0.25],
  'hab-noon-prayer': [0.7, 0],
  'hab-outside': [0.35, 0.25],
  'hab-meditate': [0.5, 0.2],
  'hab-read': [0.25, 0.1],
  'hab-pm-hygiene': [0.75, 0],
  'hab-pm-prayer': [0.7, 0],
  'hab-plan': [0.45, 0.2],
}

// A fixed seed gives the same data each time.
function random(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

export async function seedDemo(today) {
  if (await getMeta('demoSeeded')) return
  const rnd = random(42)
  const start = addDays(today, -DAYS)
  const now = Date.now()
  const habits = await db.habits.toArray()

  const skips = [
    { id: newId(), habitId: ALL, from: addDays(today, -41), to: addDays(today, -39), note: 'Weekend trip' },
    { id: newId(), habitId: 'hab-exercise', from: addDays(today, -20), to: addDays(today, -14), note: 'Sore knee' },
    { id: newId(), habitId: 'hab-read', from: addDays(today, 2), to: addDays(today, 4), note: 'Busy days' },
  ]
  const restDays = (habitId, day) => skips.some((s) => (s.habitId === habitId || s.habitId === ALL) && s.from <= day && day <= s.to)

  const checkins = []
  for (let day = start; day < today; day = addDays(day, 1)) {
    const hard = weekday(day) === 4 ? 0.6 : 1
    for (const h of habits) {
      const [done, backup] = CHANCE[h.id] ?? [0.6, 0]
      if (restDays(h.id, day)) continue
      const r = rnd()
      let status = null
      if (r < 0.03) status = 'skip'
      else if (r < done * hard) status = 'done'
      else if (rnd() < backup) status = 'backup'
      if (status) {
        checkins.push({
          id: checkinId(h.id, day), habitId: h.id, date: day, status,
          backup: status === 'backup' ? h.backups?.[0] ?? null : null, deleted: false, updatedAt: now,
        })
      }
    }
  }
  for (const id of ['hab-water', 'hab-am-hygiene']) {
    checkins.push({ id: checkinId(id, today), habitId: id, date: today, status: 'done', backup: null, deleted: false, updatedAt: now })
  }

  const resources = [
    { id: newId(), ownerId: 'hab-read', kind: 'book', title: 'Atomic Habits', url: '', text: 'Read one chapter each week.' },
    { id: newId(), ownerId: 'hab-meditate', kind: 'note', title: 'How to start', url: '', text: 'Sit down. Breathe in for 4, out for 6. Count 10 breaths.' },
    { id: newId(), ownerId: 'hab-outside', kind: 'link', title: 'Botanical garden', url: 'example.com', text: '' },
    { id: newId(), ownerId: 'cat-body', kind: 'event', title: 'Healthy eating seminar', url: '', text: 'Saturday, 10:00' },
  ].map((r) => ({ ...r, updatedAt: now }))

  await db.transaction('rw', db.habits, db.checkins, db.skips, db.resources, db.meta, async () => {
    await db.habits.bulkPut(habits.map((h) => ({ ...h, createdOn: start })))
    await db.checkins.bulkPut(checkins)
    await db.skips.bulkPut(skips.map((s) => ({ ...s, updatedAt: now })))
    await db.resources.bulkPut(resources)
    await setMeta('demoSeeded', true)
  })
}

// Demo routines of different kinds. They have their own marker, so that an older demo database also gets them.
const DEMO_ROUTINES = [
  {
    id: 'demo-rtn-skincare', name: 'Morning skincare', habitId: 'hab-am-hygiene', days: [0, 1, 2, 3, 4, 5, 6],
    steps: [
      { name: 'Rinse face with cool water', detail: '' },
      { name: 'Cleanser', detail: '30 sec' },
      { name: 'Moisturiser', detail: '' },
      { name: 'Sunscreen', detail: 'even on cloudy days' },
    ],
  },
  {
    id: 'demo-rtn-winddown', name: 'Wind-down', habitId: 'hab-plan', days: [0, 1, 2, 3, 4],
    steps: [
      { name: 'Phone on the charger, outside the bedroom', detail: '' },
      { name: 'Write one thing for tomorrow', detail: '2 min' },
      { name: 'Lights low', detail: '' },
      { name: 'Read or stretch', detail: '10 min' },
    ],
  },
  {
    id: 'demo-rtn-breathing', name: 'Box breathing', habitId: 'hab-meditate', days: [1, 3, 5],
    steps: [
      { name: 'Breathe in', detail: '4 sec' },
      { name: 'Hold', detail: '4 sec' },
      { name: 'Breathe out', detail: '4 sec' },
      { name: 'Hold', detail: '4 sec' },
      { name: 'Repeat', detail: '5 rounds' },
    ],
  },
  {
    id: 'demo-rtn-outing', name: 'Weekend outing', habitId: 'hab-outside', days: [6],
    steps: [
      { name: 'Pick a place from the list', detail: 'see notes' },
      { name: 'Pack water and a snack', detail: '' },
      { name: 'Leave the house before noon', detail: '' },
    ],
  },
  {
    id: 'demo-rtn-reset', name: 'Sunday home reset', habitId: null, days: [0],
    steps: [
      { name: 'Clear the kitchen table', detail: '5 min' },
      { name: 'Start a load of laundry', detail: '' },
      { name: 'Look at next week', detail: '10 min' },
    ],
  },
]

export async function seedDemoRoutines() {
  if (await getMeta('demoRoutinesSeeded')) return
  const now = Date.now()
  await db.transaction('rw', db.routines, db.meta, async () => {
    await db.routines.bulkPut(DEMO_ROUTINES.map((r, i) => ({ ...withStepIds(r), order: 10 + i, updatedAt: now })))
    await setMeta('demoRoutinesSeeded', true)
  })
}

// Simple drawings for demo images. They are inline SVG, so they work offline.
const svg = (body, bg) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="${bg}"/>${body}</svg>`)

const DEMO_IMAGES = {
  skincare: svg(
    `<rect x="95" y="90" width="60" height="120" rx="14" fill="#fffdf9"/><rect x="110" y="70" width="30" height="24" rx="6" fill="#ddb2a4"/>
     <rect x="175" y="120" width="70" height="90" rx="18" fill="#b3a8d4"/><rect x="195" y="104" width="30" height="18" rx="5" fill="#fffdf9"/>
     <rect x="265" y="100" width="44" height="110" rx="12" fill="#9bc1d3"/><circle cx="287" cy="88" r="12" fill="#fffdf9"/>
     <rect x="60" y="208" width="280" height="10" rx="5" fill="#d9c296"/>`,
    '#f3e7e1',
  ),
  winddown: svg(
    `<circle cx="300" cy="80" r="38" fill="#f6f3ee"/><circle cx="318" cy="68" r="36" fill="#3a4250"/>
     <circle cx="80" cy="60" r="3" fill="#f6f3ee"/><circle cx="140" cy="100" r="2" fill="#f6f3ee"/><circle cx="210" cy="50" r="2.5" fill="#f6f3ee"/>
     <rect x="60" y="170" width="280" height="50" rx="16" fill="#b3a8d4"/><rect x="80" y="150" width="90" height="34" rx="14" fill="#fffdf9"/>`,
    '#3a4250',
  ),
  breathing: svg(
    `<circle cx="200" cy="130" r="100" fill="#dfeade"/><circle cx="200" cy="130" r="72" fill="#c3d8c7"/>
     <circle cx="200" cy="130" r="44" fill="#8fae9a"/><circle cx="200" cy="130" r="16" fill="#fffdf9"/>`,
    '#f6f3ee',
  ),
  outing: svg(
    `<circle cx="300" cy="70" r="30" fill="#e8c77a"/><path d="M0 200 Q100 110 200 180 T400 160 V260 H0Z" fill="#8fae9a"/>
     <path d="M0 230 Q120 170 240 220 T400 210 V260 H0Z" fill="#5f8a70"/><path d="M160 260 Q190 220 230 205" stroke="#f6f3ee" stroke-width="8" fill="none" stroke-linecap="round"/>`,
    '#dcebf0',
  ),
  book: svg(
    `<path d="M200 80 Q150 60 90 70 V200 Q150 190 200 210Z" fill="#fffdf9"/><path d="M200 80 Q250 60 310 70 V200 Q250 190 200 210Z" fill="#f6f3ee"/>
     <path d="M200 80 V210" stroke="#d9c296" stroke-width="3"/><g stroke="#d9c296" stroke-width="3" stroke-linecap="round">
     <path d="M110 100 H180"/><path d="M110 120 H180"/><path d="M110 140 H170"/><path d="M220 100 H290"/><path d="M220 120 H290"/></g>`,
    '#e9dcc2',
  ),
  walk: svg(
    `<path d="M70 190 Q90 150 150 160 L210 170 Q230 175 230 195 L70 200Z" fill="#9bc1d3"/><rect x="70" y="196" width="160" height="12" rx="6" fill="#3a413d"/>
     <path d="M190 120 Q210 100 260 110 L330 120 Q350 124 350 144 L190 150Z" fill="#ddb2a4"/><rect x="190" y="146" width="160" height="12" rx="6" fill="#3a413d"/>`,
    '#eef1ea',
  ),
}

export async function seedDemoExtras(today) {
  if (await getMeta('demoExtrasSeeded')) return
  const now = Date.now()
  const image = (ownerId, key) => ({ id: `demo-img-${ownerId}`, ownerId, file: `demo-${key}.svg`, order: 0, updatedAt: now, key })
  const images = [
    image('demo-rtn-skincare', 'skincare'),
    image('demo-rtn-winddown', 'winddown'),
    image('demo-rtn-breathing', 'breathing'),
    image('demo-rtn-outing', 'outing'),
    image('hab-read', 'book'),
    image('hab-exercise', 'walk'),
  ]
  const resources = [
    { id: newId(), ownerId: 'demo-rtn-breathing', kind: 'note', title: 'If your mind wanders', url: '', text: 'That is normal. Notice it and start the count again.' },
    { id: newId(), ownerId: 'demo-rtn-skincare', kind: 'link', title: 'How much sunscreen to use', url: 'example.com/sunscreen', text: '' },
    { id: newId(), ownerId: 'demo-rtn-outing', kind: 'note', title: 'Places', url: '', text: 'Botanical garden\nRiver path\nThe new café on 5th' },
  ].map((r) => ({ ...r, updatedAt: now }))

  // Step checks for the last two weeks, so that past days in the day view show a filled-in checklist.
  const rnd = random(7)
  const routines = (await db.routines.toArray()).filter((r) => !r.deleted && r.habitId)
  const steplogs = []
  for (let i = 1; i <= 14; i++) {
    const day = addDays(today, -i)
    for (const r of routines) {
      if (!(r.days ?? []).includes(weekday(day))) continue
      const done = (r.steps ?? []).filter(() => rnd() < 0.75).map((s) => s.id)
      if (done.length) steplogs.push({ id: stepLogId(r.id, day), routineId: r.id, date: day, done, deleted: false, updatedAt: now })
    }
  }

  await db.transaction('rw', db.images, db.imageBlobs, db.resources, db.steplogs, db.meta, async () => {
    await db.imageBlobs.bulkPut(images.map((i) => ({ id: i.id, blob: dataUrlToBlob(DEMO_IMAGES[i.key]), saved: false })))
    await db.images.bulkPut(images.map(({ key, ...i }) => i))
    await db.resources.bulkPut(resources)
    await db.steplogs.bulkPut(steplogs)
    await setMeta('demoExtrasSeeded', true)
  })
}

// Demo images and notes for single routine steps.
const STEP_IMAGES = {
  squat: svg(
    `<circle cx="200" cy="62" r="20" fill="#5f8a70"/><path d="M200 84 L200 140 L160 150 L170 205" stroke="#5f8a70" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
     <path d="M200 140 L240 150 L230 205" stroke="#8fae9a" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
     <path d="M200 100 L255 105" stroke="#5f8a70" stroke-width="12" stroke-linecap="round"/><rect x="110" y="210" width="180" height="8" rx="4" fill="#d9c296"/>`,
    '#eef1ea',
  ),
  lunge: svg(
    `<circle cx="190" cy="58" r="20" fill="#5f8a70"/><path d="M190 80 L195 140 L140 160 L130 205" stroke="#5f8a70" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
     <path d="M195 140 L260 180 L290 205" stroke="#8fae9a" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
     <rect x="90" y="210" width="230" height="8" rx="4" fill="#d9c296"/>`,
    '#eef1ea',
  ),
  pushup: svg(
    `<circle cx="300" cy="120" r="18" fill="#5f8a70"/><path d="M285 132 L120 170" stroke="#5f8a70" stroke-width="14" stroke-linecap="round"/>
     <path d="M260 138 L262 200" stroke="#8fae9a" stroke-width="12" stroke-linecap="round"/><path d="M120 170 L95 200" stroke="#5f8a70" stroke-width="12" stroke-linecap="round"/>
     <rect x="70" y="204" width="260" height="8" rx="4" fill="#d9c296"/>`,
    '#eef1ea',
  ),
}

export async function seedDemoStepExtras() {
  if (await getMeta('demoStepExtrasSeeded')) return
  const now = Date.now()
  const images = [
    ['rtn-legs-s0', 'squat'],
    ['rtn-legs-s1', 'lunge'],
    ['rtn-upper-s0', 'pushup'],
  ].map(([ownerId, key]) => ({ id: `demo-img-${ownerId}`, ownerId, file: `demo-${key}.svg`, order: 0, updatedAt: now, key }))
  const resources = [
    { ownerId: 'rtn-legs-s0', kind: 'link', title: 'How to squat (video)', url: 'example.com/squat', text: '' },
    { ownerId: 'rtn-legs-s0', kind: 'note', title: 'Form', url: '', text: 'Feet shoulder-width apart. Knees follow the toes.' },
    { ownerId: 'rtn-legs-s1', kind: 'link', title: 'Lunge guide', url: 'example.com/lunge', text: '' },
    { ownerId: 'rtn-upper-s0', kind: 'note', title: 'Easier version', url: '', text: 'Do them against a wall or a table.' },
    { ownerId: 'demo-rtn-skincare-s1', kind: 'note', title: 'Which cleanser', url: '', text: 'The gentle one in the blue bottle.' },
    { ownerId: 'demo-rtn-breathing-s0', kind: 'link', title: 'Breathing timer', url: 'example.com/breathe', text: '' },
  ].map((r) => ({ ...r, id: newId(), updatedAt: now }))

  await db.transaction('rw', db.images, db.imageBlobs, db.resources, db.meta, async () => {
    await db.imageBlobs.bulkPut(images.map((i) => ({ id: i.id, blob: dataUrlToBlob(STEP_IMAGES[i.key]), saved: false })))
    await db.images.bulkPut(images.map(({ key, ...i }) => i))
    await db.resources.bulkPut(resources)
    await setMeta('demoStepExtrasSeeded', true)
  })
}

// A habit with routines at three times of day, and a habit with no time of day.
export async function seedDemoTimes(today) {
  if (await getMeta('demoTimesSeeded')) return
  const now = Date.now()
  const start = addDays(today, -30)
  const physio = {
    id: 'demo-hab-physio', name: 'Physio exercises', groupIds: [], categoryId: 'cat-body',
    days: [0, 1, 2, 3, 4, 5, 6], backups: ['Gentle stretch, 5 min'], order: 50, createdOn: start, updatedAt: now,
  }
  const slot = (id, name, groupId, steps) =>
    withStepIds({ id, name, habitId: physio.id, groupIds: [groupId], days: [0, 1, 2, 3, 4, 5, 6], order: 60, steps, updatedAt: now })
  const routines = [
    slot('demo-rtn-physio-am', 'Morning set', 'grp-morning', [{ name: 'Neck rolls', detail: '× 10' }, { name: 'Shoulder blade squeeze', detail: '× 10' }]),
    slot('demo-rtn-physio-noon', 'Midday set', 'grp-noon', [{ name: 'Wall push', detail: '× 10' }, { name: 'Chin tucks', detail: '× 10' }]),
    slot('demo-rtn-physio-pm', 'Evening set', 'grp-evening', [{ name: 'Hamstring stretch', detail: '30 sec each leg' }, { name: 'Ankle circles', detail: '× 10' }]),
  ]

  const rnd = random(11)
  const checkins = []
  for (let day = start; day < today; day = addDays(day, 1)) {
    for (const r of routines) {
      const x = rnd()
      // The midday set is the one that is often missed.
      const doneChance = r.groupIds[0] === 'grp-noon' ? 0.45 : 0.8
      const status = x < doneChance ? 'done' : x < doneChance + 0.1 ? 'backup' : null
      if (status) {
        checkins.push({
          id: checkinId(physio.id, day, r.id, r.groupIds[0]), habitId: physio.id, routineId: r.id, time: r.groupIds[0], date: day, status,
          backup: status === 'backup' ? physio.backups[0] : null, deleted: false, updatedAt: now,
        })
      }
    }
  }
  checkins.push({
    id: checkinId(physio.id, today, routines[0].id, 'grp-morning'), habitId: physio.id, routineId: routines[0].id, time: 'grp-morning', date: today,
    status: 'done', backup: null, deleted: false, updatedAt: now,
  })

  await db.transaction('rw', db.habits, db.routines, db.checkins, db.meta, async () => {
    const water = await db.habits.get('hab-water')
    if (water) await db.habits.put({ ...water, groupIds: [], groupId: undefined, updatedAt: now })
    await db.habits.put(physio)
    await db.routines.bulkPut(routines)
    await db.checkins.bulkPut(checkins)
    await setMeta('demoTimesSeeded', true)
  })
}

// "Drink water" as a counter: 8 glasses a day, with made-up counts.
export async function seedDemoCounter(today) {
  if (await getMeta('demoCounterSeeded')) return
  const water = await db.habits.get('hab-water')
  if (!water) return
  const now = Date.now()
  const rnd = random(23)
  const checkins = []
  for (let day = water.createdOn ?? addDays(today, -90); day <= today; day = addDays(day, 1)) {
    const count = day === today ? 3 : Math.floor(rnd() * 8) + 3
    checkins.push({
      id: checkinId(water.id, day), habitId: water.id, routineId: null, time: null, date: day,
      status: count >= 8 ? 'done' : 'progress', count, backup: null, deleted: false, updatedAt: now,
    })
  }
  await db.transaction('rw', db.habits, db.checkins, db.meta, async () => {
    await db.habits.put({ ...water, name: 'Drink water', target: 8, unit: 'glasses', updatedAt: now })
    await db.checkins.bulkPut(checkins)
    await setMeta('demoCounterSeeded', true)
  })
}

// A mood habit with made-up moods and a few notes.
export async function seedDemoMood(today) {
  if (await getMeta('demoMoodSeeded')) return
  const now = Date.now()
  const rnd = random(31)
  const start = addDays(today, -60)
  // Notes for low, middle and high moods, so that each note fits its mood.
  const notes = [
    ['Headache most of the day.', 'Too many meetings. Tired by the evening.'],
    ['Rainy and quiet. Not bad, not great.', 'A slow day. Nothing special.'],
    ['Long walk with a friend.', 'Finished a hard task. Proud of it.', 'Slept well and had a slow breakfast.'],
  ]
  const pick = (list) => list[Math.floor(rnd() * list.length)]
  const checkins = []
  for (let day = start; day < today; day = addDays(day, 1)) {
    if (rnd() < 0.15) continue
    const mood = Math.min(5, Math.max(1, Math.round(2.4 + rnd() * 2.8)))
    checkins.push({
      id: checkinId('demo-hab-mood', day), habitId: 'demo-hab-mood', routineId: null, time: null, date: day,
      status: 'done', mood, note: rnd() < 0.4 ? pick(notes[mood <= 2 ? 0 : mood === 3 ? 1 : 2]) : '', backup: null, deleted: false, updatedAt: now,
    })
  }
  const habit = {
    id: 'demo-hab-mood', name: 'How do I feel today?', kind: 'mood', groupIds: ['grp-night'], categoryId: 'cat-mind',
    order: 0, backups: [], days: [0, 1, 2, 3, 4, 5, 6], createdOn: start, updatedAt: now,
  }
  await db.transaction('rw', db.habits, db.checkins, db.meta, async () => {
    await db.habits.put(habit)
    await db.checkins.bulkPut(checkins)
    await setMeta('demoMoodSeeded', true)
  })
}
