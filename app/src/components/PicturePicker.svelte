<script>
  import { ILLUSTRATIONS, matchIllustration, illustrationUrl } from '../lib/illustrations.js'
  import { addIllustration } from '../lib/pictures.js'

  // A pop-up with the drawing library. name is used to put the best match first.
  let { ownerId, name = '', open = $bindable(false) } = $props()

  const best = $derived(matchIllustration(name))
  const list = $derived(best ? [best, ...ILLUSTRATIONS.filter((i) => i !== best)] : ILLUSTRATIONS)

  let dialog
  $effect(() => {
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  })

  async function pick(item) {
    await addIllustration(ownerId, item)
    dialog.close()
  }
</script>

<dialog bind:this={dialog} onclose={() => (open = false)} onclick={(e) => e.target === dialog && dialog.close()}>
  {#if open}
    <div class="body">
      <div class="row top">
        <h2>Pick a picture</h2>
        <button class="quiet close" onclick={() => dialog.close()} aria-label="Close">✕</button>
      </div>
      <div class="grid">
        {#each list as item (item.key)}
          <button class={['pic', { best: item === best }]} onclick={() => pick(item)}>
            <img src={illustrationUrl(item)} alt="" />
            <span class="small">{item.title}{item === best ? ' · best match' : ''}</span>
          </button>
        {/each}
      </div>
    </div>
  {/if}
</dialog>

<style>
  dialog {
    border: none;
    padding: 0;
    width: min(720px, calc(100vw - 32px));
    max-height: calc(100vh - 48px);
    border-radius: 20px;
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 12px 48px rgb(0 0 0 / 20%);
  }

  dialog::backdrop {
    background: rgb(30 35 32 / 45%);
  }

  .body {
    display: grid;
    gap: 1rem;
    padding: 1.25rem 1.5rem;
  }

  .top {
    justify-content: space-between;
  }

  h2 {
    font-size: 1.15rem;
  }

  .close {
    padding: 0.2rem 0.5rem;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 0.6rem;
  }

  .pic {
    display: grid;
    gap: 0.3rem;
    padding: 0.4rem;
    border-radius: 12px;
    text-align: center;
  }

  .pic.best {
    border-color: var(--accent);
    background: var(--accent-soft);
  }

  .pic img {
    width: 100%;
    border-radius: 8px;
    display: block;
  }
</style>
