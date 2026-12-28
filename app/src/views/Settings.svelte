<script>
  import { settings, setSetting } from '../lib/settings.svelte.js'
  import { celebrate, celebrateFreeze } from '../lib/celebrate.svelte.js'
  import { unlockAudio } from '../lib/sounds.js'
  import { exportFile } from '../lib/sync.js'
  import { deleteHistory, deleteEverything } from '../lib/reset.js'
  import { DEMO } from '../lib/db.js'

  let message = $state('')

  async function clearHistory() {
    const ok = confirm(
      'Delete all history?\n\nThis deletes check-ins, step checks and rest days. Your habits, routines, notes, images, times of day and categories stay. Streaks start again from today.\n\nThis cannot be undone.',
    )
    if (!ok) return
    await deleteHistory()
    message = 'History deleted. Your habits start again from today.'
  }

  async function clearAll() {
    const ok = confirm(
      'Delete everything?\n\nThis deletes all habits, routines, notes, images, times of day, categories and history. Image files are also deleted from your images folder.\n\nThis cannot be undone.',
    )
    if (!ok) return
    await deleteEverything()
    message = 'Everything is deleted. Start on the Habits page.'
  }

  function tryIt() {
    unlockAudio()
    celebrate('small')
  }
</script>

<header class="head">
  <h1>Settings</h1>
  <p class="muted">These settings are for this device only.</p>
</header>

<section class="card stack">
  <h2 class="h">Celebrations</h2>
  <p class="small muted">When you finish a habit, emojis float up the screen and a short sound plays. A whole time of day gets a bigger one.</p>
  <label class="row switch">
    <input type="checkbox" checked={settings.animations} onchange={(e) => setSetting('animations', e.target.checked)} />
    <span>Animations</span>
  </label>
  <label class="row switch">
    <input type="checkbox" checked={settings.sounds} onchange={(e) => setSetting('sounds', e.target.checked)} />
    <span>Sounds</span>
  </label>
  <div class="row">
    <button onclick={tryIt}>Try it</button>
    <button class="quiet small" onclick={() => (unlockAudio(), celebrate('big'))}>Try the big one</button>
    <button class="quiet small" onclick={() => (unlockAudio(), celebrateFreeze([{ name: 'your habit', streak: 7 }]))}>Try the streak freeze</button>
  </div>
  <p class="small muted">The step timer bell plays when Sounds is on.</p>
</section>

<section class="card stack fresh">
  <h2 class="h">Day view</h2>
  <label class="row switch">
    <input type="checkbox" checked={settings.showPictures} onchange={(e) => setSetting('showPictures', e.target.checked)} />
    <span>Show pictures<small class="hint">One picture on each card. Choose it with the ☆ on a picture.</small></span>
  </label>
  <label class="row switch">
    <input type="checkbox" checked={settings.oneAtATime} onchange={(e) => setSetting('oneAtATime', e.target.checked)} />
    <span>One at a time<small class="hint">Show only the next unfinished habit on each tab.</small></span>
  </label>
  <label class="row switch">
    <input type="checkbox" checked={settings.anytimeEverywhere} onchange={(e) => setSetting('anytimeEverywhere', e.target.checked)} />
    <span>Show Any time habits on every time tab</span>
  </label>
</section>

<section class="card stack fresh">
  <h2 class="h">Start fresh</h2>
  {#if DEMO}<p class="small muted">You are in demo mode. This changes only the demo data.</p>{/if}
  <p class="small muted">Export a copy first if you might want the data later.</p>
  <div class="row">
    <button onclick={exportFile}>Export a copy first</button>
  </div>
  <div class="choice">
    <div>
      <strong>Delete history only</strong>
      <p class="small muted">Check-ins, step checks and rest days are deleted. Habits, routines, notes, images, times of day and categories stay.</p>
    </div>
    <button class="danger" onclick={clearHistory}>Delete history</button>
  </div>
  <div class="choice">
    <div>
      <strong>Delete everything</strong>
      <p class="small muted">All habits, routines, notes, images, times of day, categories and history are deleted.</p>
    </div>
    <button class="danger" onclick={clearAll}>Delete everything</button>
  </div>
  {#if message}<p class="small ok">{message}</p>{/if}
</section>

<style>
  .head {
    margin-bottom: 1.25rem;
  }

  .head p {
    margin: 0.25rem 0 0;
  }

  .h {
    font-size: 1.05rem;
  }

  p {
    margin: 0;
  }

  .fresh {
    margin-top: 1.5rem;
  }

  .choice {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--line);
  }

  .choice p {
    margin-top: 0.15rem;
  }

  .ok {
    color: var(--accent);
  }

  .switch {
    flex-wrap: nowrap;
    align-items: flex-start;
  }

  .switch input {
    flex: none;
    margin-top: 0.2rem;
  }

  .hint {
    display: block;
    color: var(--muted);
    font-size: 0.85rem;
  }

  .switch input {
    accent-color: var(--accent);
    width: 1.1rem;
    height: 1.1rem;
  }
</style>
