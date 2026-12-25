import { addImage } from './imagestore.svelte.js'
import { ILLUSTRATIONS, matchIllustration, illustrationBlob } from './illustrations.js'

export async function addIllustration(ownerId, item) {
  await addImage(ownerId, illustrationBlob(item))
}

const PRAYER_POSES = ['qiyam', 'ruku', 'sujud']
const byKey = (key) => ILLUSTRATIONS.find((i) => i.key === key)

// Gives a matching drawing to each habit, routine and step that has no image yet. The match is by name.
// The routines of a prayer habit get the prayer poses in turn, so that they do not all look the same.
// Returns the number of drawings that were added.
export async function addPicturesToAll(data) {
  const hasImage = new Set(data.images.map((i) => i.ownerId))
  let added = 0
  const give = async (ownerId, item) => {
    if (!item || hasImage.has(ownerId)) return
    await addIllustration(ownerId, item)
    hasImage.add(ownerId)
    added++
  }

  for (const h of data.habits) {
    const category = data.categories.find((c) => c.id === h.categoryId)
    const habitMatch = matchIllustration(h.name) ?? matchIllustration(category?.name)
    await give(h.id, habitMatch)

    const routines = data.routines.filter((r) => r.habitId === h.id)
    const prayer = PRAYER_POSES.includes(habitMatch?.key)
    for (const [i, r] of routines.entries()) {
      const own = matchIllustration(r.name)
      await give(r.id, own && !(prayer && own.key === 'sujud') ? own : prayer ? byKey(PRAYER_POSES[i % 3]) : (own ?? habitMatch))
      // Steps get a drawing only when their own name matches, for example 'Squats' or 'Ruku'.
      for (const s of r.steps ?? []) await give(s.id, matchIllustration(s.name))
    }
  }
  return added
}
