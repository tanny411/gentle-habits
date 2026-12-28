import { addImage } from './imagestore.svelte.js'
import { illustrationBlob } from './illustrations.js'

export async function addIllustration(ownerId, item) {
  await addImage(ownerId, illustrationBlob(item))
}
