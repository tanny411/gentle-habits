<script>
  import { settings, setSetting } from '../lib/settings.svelte.js'
  import { celebrate } from '../lib/celebrate.svelte.js'
  import { unlockAudio } from '../lib/sounds.js'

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
  </div>
  <p class="small muted">The step timer bell plays when Sounds is on.</p>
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

  .switch input {
    accent-color: var(--accent);
    width: 1.1rem;
    height: 1.1rem;
  }
</style>
