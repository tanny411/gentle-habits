<script>
  import { imageDir, imageUrl } from '../lib/imagestore.svelte.js'
  import { tip } from '../lib/tooltip.svelte.js'

  let { image, large = false } = $props()

  let url = $state(null)

  // Load again when the images folder becomes available. The image can be in the folder only.
  $effect(() => {
    imageDir.status
    let current = true
    imageUrl(image).then((u) => current && (url = u))
    return () => (current = false)
  })
</script>

{#if url}
  <img src={url} alt="" class={{ large }} onerror={() => (url = null)} />
{:else}
  <div class="blank" {@attach tip('This image is not on this device.')}></div>
{/if}

<style>
  img,
  .blank {
    display: block;
    width: 100%;
    height: var(--tile-h, 120px);
  }

  img {
    object-fit: cover;
  }

  img.large {
    height: auto;
    max-height: 70vh;
    object-fit: contain;
  }

  .blank {
    background: var(--surface-2);
  }
</style>
