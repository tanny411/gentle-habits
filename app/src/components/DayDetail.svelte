<script>
  import { store, stepsDone } from '../lib/store.svelte.js'
  import { dayDetail, closeDayDetail } from '../lib/daydetail.svelte.js'
  import { longLabel } from '../lib/dates.js'
  import { moodOf } from '../lib/mood.js'
  import { checkinId, isMood, slotsOf, slotsOn, slotStatus, dayProgress, targetOf, countOf, isScheduled, planFor, streakInfo, routinesFor, timesLabel } from '../lib/logic.js'

  // What happened on one day, and how the number for that day was worked out.
  // With one habit it shows each part of the day, the steps and the streak. With several habits it shows each habit's share.
  const d = $derived(store.data)
  const today = $derived(store.clock.day)
  const day = $derived(dayDetail.day)

  // The habit that was opened from a list. Back returns to the list.
  let focusId = $state(null)
  const ids = $derived(focusId ? [focusId] : dayDetail.habitIds)
  const habits = $derived(ids.map((id) => d.habits.find((h) => h.id === id)).filter(Boolean))

  const groupName = (id) => {
    const g = d.groups.find((x) => x.id === id)
    return g ? `${g.emoji} ${g.name}` : ''
  }
  const num = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100))
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–')

  function restReason(h, c) {
    if (c && !c.deleted && c.status === 'skip') return 'Not today'
    if (!isScheduled(h, day)) return 'not planned on this day'
    const plan = planFor(d.skips, h.id, day)
    return plan?.note ? `rest day: ${plan.note}` : 'rest day'
  }

  // One line for each part of the day: the whole habit, or each of its time slots.
  function parts(h) {
    const target = targetOf(h)
    const list = slotsOf(h, d).length ? slotsOn(h, day, d) : [null]
    return list.map((slot) => {
      const status = slotStatus(h, day, d, slot)
      const c = d.checkinByKey.get(checkinId(h.id, day, slot?.routine?.id, slot?.time))
      const count = countOf(c)
      const value = status === 'done' || status === 'backup' ? 1 : status === 'open' && target ? Math.min(count / target, 1) : 0
      const label = slot ? [slot.routine?.name, groupName(slot.time)].filter(Boolean).join(' · ') : timesLabel(h, d) || '🕒 Any time'
      return { label, status, value, count, target, unit: h.unit, backup: c?.backup, reason: status === 'off' ? restReason(h, c) : '', optional: !!slot?.routine?.optional }
    })
  }

  function statusText(p) {
    if (p.status === 'done') return '✓ Done'
    if (p.status === 'backup') return `✓ Backup${p.backup ? `: ${p.backup}` : ''}`
    if (p.status === 'off') return `Rest (${p.reason})`
    return day === today ? 'Not done yet' : 'Not done'
  }

  // For example '5 of 6 (83%)'.
  function sum(h) {
    const total = dayProgress(h, day, d)
    if (!total.total) return 'Rest: this day is not counted.'
    return `${num(total.done)} of ${total.total} (${pct(total.done, total.total)})`
  }

  const before = (h) => day < (h.createdOn ?? day)
  const future = $derived(day > today)

  let dialog
  $effect(() => {
    if (dayDetail.open && !dialog.open) {
      focusId = null
      dialog.showModal()
    }
    if (!dayDetail.open && dialog.open) dialog.close()
  })

  const groupTotal = $derived.by(() => {
    let done = 0
    let total = 0
    for (const h of habits) {
      if (before(h)) continue
      const p = dayProgress(h, day, d)
      done += p.done
      total += p.total
    }
    return { done, total }
  })
</script>

<dialog bind:this={dialog} onclose={closeDayDetail} onclick={(e) => e.target === dialog && dialog.close()}>
  {#if dayDetail.open && day}
    <div class="body">
      <div class="row top">
        <div>
          {#if focusId}<button class="quiet small back" onclick={() => (focusId = null)}>‹ Back</button>{/if}
          <h2>{longLabel(day)}</h2>
          {#if !focusId && dayDetail.title}<p class="small muted">{dayDetail.title}</p>{/if}
        </div>
        <button class="quiet close" onclick={() => dialog.close()} aria-label="Close">✕</button>
      </div>

      {#if future}
        <p class="small muted">This day has not come yet.</p>
      {:else if habits.length === 1}
        {const h = $derived(habits[0])}
        {const info = $derived(streakInfo(h, d, today))}
        <section>
          <h3>{h.name}</h3>
          {#if before(h)}
            <p class="small muted">This habit did not exist yet on this day.</p>
          {:else}
            <ul class="parts">
              {#each parts(h) as p, i (i)}
                <li>
                  <span class="label">{p.label}{#if p.optional}<span class="small muted"> · optional, not counted</span>{/if}</span>
                  <span class={['state', p.status]}>{statusText(p)}</span>
                  <span class="small muted">{p.target ? `${p.count} of ${p.target}${p.unit ? ` ${p.unit}` : ''}` : ''}</span>
                  <span class="value small">{p.status === 'off' || p.optional ? '–' : num(p.value)}</span>
                </li>
              {/each}
            </ul>
            <p class="calc"><strong>This day:</strong> {sum(h)}</p>
            {#if isMood(h)}
              {const c = $derived(d.checkinByKey.get(checkinId(h.id, day)))}
              {const m = $derived(c && !c.deleted && c.status === 'done' ? moodOf(c.mood) : null)}
              {#if m}
                <p class="mood"><span class="face" aria-hidden="true">{m.face}</span> <strong>{m.label}</strong></p>
                {#if c.note}<p class="small mood-note">“{c.note}”</p>{/if}
              {/if}
            {/if}
            <p class="small muted">
              🔥 Streak on this day: {info.values.get(day) ?? 0}
              {#if info.frozen.has(day)} · 🧊 a streak freeze covered this day{/if}
              {#if info.earned.has(day)} · 🧊 a streak freeze was earned on this day{/if}
            </p>

            {#each routinesFor(h, d.routines, day) as r (r.id)}
              {const done = $derived.by(() => (d.steplogByKey, stepsDone(r.id, day)))}
              <div class="routine">
                <p class="small"><strong>{r.name}</strong> <span class="muted">· {(r.steps ?? []).filter((s) => done.has(s.id)).length} of {(r.steps ?? []).length} steps</span></p>
                <ul class="steps small">
                  {#each r.steps ?? [] as s (s.id)}
                    <li class={{ ticked: done.has(s.id) }}>{done.has(s.id) ? '✓' : '○'} {s.name}{#if s.detail}<span class="muted"> · {s.detail}</span>{/if}</li>
                  {/each}
                </ul>
              </div>
            {/each}
            {#if routinesFor(h, d.routines, day).length}
              <p class="small muted">Step ticks are a checklist only. They do not change the number for the day.</p>
            {/if}
          {/if}
        </section>
      {:else}
        <ul class="parts">
          {#each habits as h (h.id)}
            {const p = $derived(dayProgress(h, day, d))}
            <li>
              <button class="quiet label link" onclick={() => (focusId = h.id)}>{h.name}</button>
              <span class="state small muted">
                {before(h) ? 'not made yet' : p.status === 'off' ? 'rest' : p.total > 1 ? `${num(p.done)} of ${p.total} times` : p.status === 'open' ? (targetOf(h) ? `${num(p.done * targetOf(h))} of ${targetOf(h)}` : day === today ? 'not done yet' : 'not done') : 'done'}
              </span>
              <span></span>
              <span class="value small">{before(h) || p.status === 'off' ? '–' : `${num(p.done)} / ${p.total}`}</span>
            </li>
          {/each}
        </ul>
        <p class="calc">
          <strong>This day:</strong>
          {groupTotal.total ? `${num(groupTotal.done)} of ${num(groupTotal.total)} (${pct(groupTotal.done, groupTotal.total)})` : 'nothing planned'}
        </p>
        <p class="small muted">A habit with several times counts each time. Rest days are not counted. Click a habit for its details.</p>
      {/if}

      <div class="row end">
        <a href={`#today/${day}`} onclick={() => dialog.close()}>Open this day</a>
        <span class="grow"></span>
        <button onclick={() => dialog.close()}>Close</button>
      </div>
    </div>
  {/if}
</dialog>

<style>
  .mood {
    margin: 0.25rem 0 0;
  }

  .mood .face {
    font-size: 1.4rem;
  }

  .mood-note {
    margin: 0.25rem 0 0;
    white-space: pre-wrap;
  }

  dialog {
    border: none;
    padding: 0;
    width: min(560px, calc(100vw - 32px));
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
    gap: 0.9rem;
    padding: 1.25rem 1.5rem;
  }

  .top {
    justify-content: space-between;
    align-items: start;
  }

  h2 {
    font-size: 1.2rem;
  }

  h3 {
    font-size: 1.05rem;
    margin-bottom: 0.5rem;
  }

  p {
    margin: 0;
  }

  .back {
    padding: 0;
    margin-bottom: 0.25rem;
  }

  .close {
    padding: 0.2rem 0.5rem;
  }

  .parts {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.35rem;
  }

  .parts li {
    display: grid;
    grid-template-columns: 1fr auto auto auto;
    gap: 0.75rem;
    align-items: baseline;
    padding: 0.4rem 0.6rem;
    border-radius: 10px;
    background: var(--surface-2);
  }

  .label {
    min-width: 0;
  }

  .link {
    padding: 0;
    text-align: left;
    color: var(--text);
    text-decoration: underline;
    text-decoration-color: var(--line);
  }

  .state.done,
  .state.backup {
    color: var(--accent);
    font-weight: 600;
  }

  .value {
    font-variant-numeric: tabular-nums;
    min-width: 2.5rem;
    text-align: right;
  }

  .calc {
    padding: 0.5rem 0.75rem;
    border-radius: 10px;
    background: var(--accent-soft);
  }

  .routine {
    margin-top: 0.5rem;
  }

  .steps {
    list-style: none;
    margin: 0.2rem 0 0;
    padding: 0;
  }

  .steps li {
    color: var(--muted);
  }

  .steps li.ticked {
    color: var(--text);
  }

  .end {
    border-top: 1px solid var(--line);
    padding-top: 0.75rem;
  }

  .grow {
    flex: 1;
  }
</style>
