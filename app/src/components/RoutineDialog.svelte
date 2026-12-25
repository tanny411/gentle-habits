<script>
  import { store } from '../lib/store.svelte.js'
  import RoutineEditor from './RoutineEditor.svelte'

  // A pop-up with the routine editor. routineId null closes it.
  let { routineId, onclose } = $props()

  const routine = $derived(routineId ? store.data.routines.find((r) => r.id === routineId) : null)

  let dialog

  // A text field saves when it loses focus. Closing removes the field before that can happen.
  // Therefore the field loses focus first, and its change is saved.
  function close() {
    document.activeElement?.blur?.()
    dialog.close()
  }

  function cancel(e) {
    e.preventDefault()
    close()
  }

  $effect(() => {
    if (routine && !dialog.open) dialog.showModal()
    if (!routine && dialog.open) dialog.close()
  })
</script>

<dialog bind:this={dialog} {onclose} oncancel={cancel} onclick={(e) => e.target === dialog && close()}>
  {#if routine}
    <div class="body">
      <div class="row top">
        <h2>Routine</h2>
        <button class="quiet close" onclick={close} aria-label="Close">✕</button>
      </div>
      <RoutineEditor {routine} ondelete={close} />
      <div class="row end">
        <span class="small muted">Changes are saved as you type.</span>
        <span class="grow"></span>
        <button class="primary" onclick={close}>Done</button>
      </div>
    </div>
  {/if}
</dialog>

<style>
  dialog {
    border: none;
    padding: 0;
    width: min(680px, calc(100vw - 32px));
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
    font-size: 1.1rem;
  }

  .close {
    padding: 0.2rem 0.5rem;
  }

  .end {
    border-top: 1px solid var(--line);
    padding-top: 0.75rem;
  }

  .grow {
    flex: 1;
  }
</style>
