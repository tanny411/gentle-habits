<script>
  import { store } from '../lib/store.svelte.js'
  import { addImage, deleteImage, imageDir, coverOf, setCover } from '../lib/imagestore.svelte.js'
  import { tip } from '../lib/tooltip.svelte.js'
  import ImageTile from './ImageTile.svelte'
  import PicturePicker from './PicturePicker.svelte'

  // With editable set, you can add and delete images. The owner is a habit or a routine.
  // small gives smaller tiles, for example for routine steps. name puts the best drawing first in the library.
  // choosable shows a star on each picture, to choose the one that the day view shows.
  let { ownerId, editable = false, small = false, name = '', choosable = false } = $props()
  const cover = $derived(coverOf(ownerId, store.data.images))
  let picking = $state(false)

  const images = $derived(store.data.images.filter((i) => i.ownerId === ownerId))
  let busy = $state(false)
  let error = $state('')
  let large = $state(null)

  async function add(e) {
    const files = [...(e.target.files ?? [])]
    e.target.value = ''
    busy = true
    error = ''
    try {
      for (const f of files) await addImage(ownerId, f)
    } catch (err) {
      error = `This image could not be added: ${err.message}`
    }
    busy = false
  }
</script>

{#if images.length}
  <div class={["gallery", { small }]}>
    {#each images as img (img.id)}
      <figure class={{ wide: large === img.id }}>
        <button class="open" onclick={() => (large = large === img.id ? null : img.id)} aria-label="Show larger">
          <ImageTile image={img} large={large === img.id} />
        </button>
        {#if editable}
          <button class="quiet small del" onclick={() => confirm('Delete this image?') && deleteImage(img)} aria-label="Delete image">✕</button>
        {/if}
        {#if choosable && images.length > 1}
          <button
            class={['quiet', 'small', 'star', { on: cover?.id === img.id }]}
            onclick={() => setCover(img, store.data.images)}
            aria-label="Show this picture on the day view"
            aria-pressed={cover?.id === img.id}
            {@attach tip(cover?.id === img.id ? 'Shown on the day view' : 'Show on the day view')}
          >{cover?.id === img.id ? '★' : '☆'}</button>
        {/if}
      </figure>
    {/each}
  </div>
{/if}

{#if editable}
  <div class="row add">
    <label class="file small">
      <input type="file" accept="image/*" multiple onchange={add} disabled={busy} />
      <span class="button">{busy ? 'Adding…' : '+ Add images'}</span>
    </label>
    <button class="small" onclick={() => (picking = true)}>+ From library</button>
  </div>
  <PicturePicker {ownerId} {name} bind:open={picking} />
  {#if imageDir.status === 'none' || imageDir.status === 'needs-permission'}
    <p class="small muted">
      The images are only in this browser until you choose an images folder on <a href="#data">Your data</a>.
    </p>
  {/if}
  {#if error}<p class="small err">{error}</p>{/if}
{/if}

<style>
  .gallery {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 0.5rem;
    margin: 0.5rem 0;
  }

  .gallery.small {
    --tile-h: 72px;
    grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  }

  figure {
    margin: 0;
    position: relative;
  }

  figure.wide {
    grid-column: 1 / -1;
  }

  .open {
    display: block;
    width: 100%;
    padding: 0;
    border: none;
    border-radius: 12px;
    overflow: hidden;
    background: var(--surface-2);
  }

  .del {
    position: absolute;
    top: 0.25rem;
    right: 0.25rem;
    background: var(--surface);
    padding: 0.1rem 0.45rem;
  }

  .star {
    position: absolute;
    top: 0.25rem;
    left: 0.25rem;
    background: var(--surface);
    padding: 0.05rem 0.4rem;
    line-height: 1.3;
  }

  .star.on {
    color: #c99a2e;
  }

  .file input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
  }

  .add {
    gap: 0.4rem;
  }

  .button {
    display: inline-block;
    border: 1px solid var(--line);
    background: var(--surface);
    border-radius: 999px;
    padding: 0.3rem 0.9rem;
    cursor: pointer;
  }

  .file:focus-within .button,
  .button:hover {
    border-color: var(--accent);
  }

  p {
    margin: 0.35rem 0 0;
  }

  .err {
    color: #b0574a;
  }
</style>
