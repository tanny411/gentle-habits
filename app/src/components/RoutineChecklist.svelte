<script>
  import { store, stepsDone, toggleStep } from '../lib/store.svelte.js'
  import Images from './Images.svelte'
  import Resources from './Resources.svelte'

  // The steps of a routine for one day. The checks do not change the habit status or the streak.
  // checkable false shows the steps as a plain list. notPlanned adds a note that the routine is not planned on this day.
  // details adds the images, notes and links of each step. The day view leaves them out to stay short.
  // collapsible shows only the title until you open it. The day view uses it to stay short.
  let { routine, day, readonly = false, checkable = true, notPlanned = false, details = false, collapsible = false } = $props()

  let open = $state(false)
  const showSteps = $derived(!collapsible || open)

  const done = $derived.by(() => {
    store.data.steplogByKey
    return stepsDone(routine.id, day)
  })
  const steps = $derived(routine.steps ?? [])
  const count = $derived(steps.filter((s) => done.has(s.id)).length)
  const resourcesOf = (id) => store.data.resources.filter((r) => r.ownerId === id)
</script>

<div class="routine">
  {#if collapsible}
    <button class="quiet title small toggle" onclick={() => (open = !open)} aria-expanded={open}>
      <span class="caret" aria-hidden="true">{open ? '▾' : '▸'}</span>
      <strong>{routine.name}</strong>
      {#if checkable && steps.length}<span class="muted"> · {count} of {steps.length}</span>{/if}
    </button>
  {:else}
    <p class="title small">
      <strong>{routine.name}</strong>
      {#if checkable && steps.length}<span class="muted"> · {count} of {steps.length}</span>{/if}
      {#if notPlanned}<span class="muted"> · not planned on this day</span>{/if}
    </p>
  {/if}
  {#if showSteps}
  <ul>
    {#each steps as step (step.id)}
      <li>
        {#if checkable}
          <label class={['step', { checked: done.has(step.id), readonly }]}>
            <input type="checkbox" checked={done.has(step.id)} disabled={readonly} onchange={() => toggleStep(routine.id, step.id, day)} />
            <span class="text">{step.name}{#if step.detail}<span class="muted"> · {step.detail}</span>{/if}</span>
          </label>
        {:else}
          <p class="step plain"><span aria-hidden="true">•</span> <span>{step.name}{#if step.detail}<span class="muted"> · {step.detail}</span>{/if}</span></p>
        {/if}
        {#if details}
          <div class="extras">
            <Images ownerId={step.id} small />
            {#if resourcesOf(step.id).length}<Resources resources={resourcesOf(step.id)} />{/if}
          </div>
        {/if}
      </li>
    {/each}
  </ul>
  {/if}
</div>

<style>
  .routine {
    margin-top: 0.75rem;
    background: var(--surface-2);
    border-radius: 12px;
    padding: 0.6rem 0.9rem;
  }

  .title {
    margin: 0 0 0.3rem;
  }

  .toggle {
    display: flex;
    align-items: baseline;
    gap: 0.35rem;
    width: 100%;
    padding: 0;
    margin: 0;
    text-align: left;
    color: var(--text);
  }

  .toggle[aria-expanded='true'] {
    margin-bottom: 0.3rem;
  }

  .caret {
    width: 0.8rem;
    color: var(--muted);
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.15rem;
  }

  .step {
    display: flex;
    gap: 0.5rem;
    align-items: start;
    cursor: pointer;
    padding: 0.15rem 0;
    font-size: 0.95rem;
    margin: 0;
  }

  .step.readonly,
  .step.plain {
    cursor: default;
  }

  input {
    accent-color: var(--accent);
    width: 1.05rem;
    height: 1.05rem;
    margin-top: 0.2rem;
    flex: none;
  }

  .checked .text {
    color: var(--muted);
    text-decoration: line-through;
    text-decoration-color: var(--line);
  }

  .extras {
    padding-left: 1.6rem;
  }

  .extras:empty {
    display: none;
  }
</style>
