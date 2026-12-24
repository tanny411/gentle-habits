<script>
  import { tip } from '../lib/tooltip.svelte.js'
  import { save, patch, remove } from '../lib/store.svelte.js'
  import { newId } from '../lib/db.js'

  // With ownerId set, the list can be edited. The owner is a habit, a category, a routine or a step.
  let { resources, ownerId = null } = $props()

  const KINDS = {
    link: { icon: '🔗', label: 'Link' },
    note: { icon: '📝', label: 'Note' },
    book: { icon: '📖', label: 'Book' },
    event: { icon: '📅', label: 'Event' },
  }

  const blank = () => ({ kind: 'link', title: '', url: '', text: '' })
  let draft = $state(blank())

  // The item that is open for editing, and a copy of its fields.
  let editingId = $state(null)
  let edit = $state(blank())

  const clean = (f) => ({ kind: f.kind, title: f.title.trim(), url: f.url.trim(), text: f.text.trim() })
  const isEmpty = (f) => !f.title.trim() && !f.url.trim() && !f.text.trim()

  function add(e) {
    e.preventDefault()
    if (isEmpty(draft)) return
    save('resources', { id: newId(), ownerId, ...clean(draft) })
    draft = { ...blank(), kind: draft.kind }
  }

  function startEdit(r) {
    editingId = r.id
    edit = { kind: r.kind ?? 'note', title: r.title ?? '', url: r.url ?? '', text: r.text ?? '' }
  }

  function saveEdit(e, r) {
    e.preventDefault()
    if (isEmpty(edit)) return
    patch('resources', r, clean(edit))
    editingId = null
  }

  function safeUrl(u) {
    return /^https?:\/\//i.test(u) ? u : `https://${u}`
  }
</script>

<ul class="list">
  {#each resources as r (r.id)}
    {#if editingId === r.id}
      <li class="editing">
        {@render fields(edit, (e) => saveEdit(e, r), 'Save', () => (editingId = null))}
      </li>
    {:else}
      <li>
        <span class="kind" {@attach tip(KINDS[r.kind]?.label)}>{KINDS[r.kind]?.icon ?? '•'}</span>
        <div class="body">
          {#if r.url}
            <a href={safeUrl(r.url)} target="_blank" rel="noreferrer">{r.title || r.url}</a>
          {:else}
            <strong>{r.title}</strong>
          {/if}
          {#if r.text}<p class="small text">{r.text}</p>{/if}
        </div>
        {#if ownerId}
          <button class="quiet small" onclick={() => startEdit(r)} aria-label="Edit {r.title}">✎</button>
          <button class="quiet small" onclick={() => confirm(`Delete "${r.title || r.url || 'this note'}"?`) && remove('resources', r)} aria-label="Delete {r.title}">✕</button>
        {/if}
      </li>
    {/if}
  {:else}
    {#if ownerId}<li class="muted small">No notes or links yet.</li>{/if}
  {/each}
</ul>

{#if ownerId && !editingId}
  <div class="add">{@render fields(draft, add, 'Add')}</div>
{/if}

{#snippet fields(f, onsubmit, label, oncancel)}
  <form class="stack form" {onsubmit}>
    <div class="row">
      <select value={f.kind} onchange={(e) => (f.kind = e.target.value)} aria-label="Type">
        {#each Object.entries(KINDS) as [k, info] (k)}
          <option value={k}>{info.icon} {info.label}</option>
        {/each}
      </select>
      <input value={f.title} oninput={(e) => (f.title = e.target.value)} placeholder="Title" aria-label="Title" />
      <input value={f.url} oninput={(e) => (f.url = e.target.value)} placeholder="Link (optional)" aria-label="Link" />
    </div>
    <textarea value={f.text} oninput={(e) => (f.text = e.target.value)} placeholder="Notes (optional)" aria-label="Notes"></textarea>
    <div class="row">
      <button type="submit" class={{ primary: oncancel }}>{label}</button>
      {#if oncancel}<button type="button" class="quiet" onclick={oncancel}>Cancel</button>{/if}
    </div>
  </form>
{/snippet}

<style>
  .list {
    list-style: none;
    padding: 0;
    margin: 0.5rem 0 0;
    display: grid;
    gap: 0.5rem;
  }

  li {
    display: flex;
    gap: 0.6rem;
    align-items: start;
  }

  .body {
    flex: 1;
    min-width: 0;
  }

  .text {
    margin: 0.1rem 0 0;
    white-space: pre-wrap;
  }

  .add {
    margin-top: 0.75rem;
  }

  .editing {
    display: block;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 0.6rem;
  }

  .form {
    gap: 0.5rem;
  }

  .form input {
    flex: 1;
    min-width: 8rem;
  }
</style>
