<script>
  import { exportFile, importFile } from '../lib/sync.js'
  import { getMeta } from '../lib/db.js'
  import { fileSync, createFile, openFile, allowAccess } from '../lib/filesync.svelte.js'
  import { imageDir, chooseImageDir, allowImageDir } from '../lib/imagestore.svelte.js'

  let lastImport = $state(null)
  let message = $state('')
  let error = $state('')

  getMeta('lastImport').then((t) => (lastImport = t))

  async function doImport(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    message = error = ''
    try {
      const c = await importFile(file)
      message = `Merged. ${c.added} new, ${c.updated} updated, ${c.same} already up to date.`
      lastImport = Date.now()
    } catch (err) {
      error = err.message
    }
  }

  const when = (t) => (t ? new Date(t).toLocaleString() : 'never')
</script>

<header class="head">
  <h1>Your data</h1>
  <p class="muted">Your data stays on this device. It is saved in a file that you choose.</p>
</header>

<section class="stack">
  <div class="card stack">
    <h2 class="h">Data file</h2>
    {#if fileSync.status === 'demo'}
      <p class="small">Demo mode does not use a data file. The demo data stays in this browser.</p>
    {:else if fileSync.status === 'unsupported'}
      <p class="small">This browser cannot save to a file. Open the app in Chrome or Edge. Until then, use Export below.</p>
    {:else if fileSync.status === 'connected'}
      <p class="small ok">✓ Every change is saved to <strong>{fileSync.name}</strong>.</p>
      <p class="small muted">Last saved: {when(fileSync.lastSaved)}</p>
      <div class="row">
        <button class="small" onclick={openFile}>Use a different file</button>
      </div>
    {:else if fileSync.status === 'needs-permission'}
      <p class="small">Chrome needs your OK to save to <strong>{fileSync.name}</strong> again.</p>
      <div class="row">
        <button class="primary" onclick={allowAccess}>Allow</button>
        <button class="small" onclick={openFile}>Choose another file</button>
      </div>
    {:else}
      {#if fileSync.status === 'error'}
        <p class="small err">{fileSync.error} The app does not write to the file until this is fixed.</p>
      {/if}
      <p class="small">
        Choose a file on this device, for example in Documents. The app saves every change to it.
        If the browser data is ever cleared, choose the same file again and everything comes back.
      </p>
      <div class="row">
        <button class="primary" onclick={createFile}>Create a new data file</button>
        <button onclick={openFile}>Use an existing data file</button>
      </div>
      <p class="small muted">
        Tip: when Chrome asks for access, choose "Allow on every visit" if it shows. Then Chrome does not ask again.
      </p>
    {/if}
  </div>

  <div class="card stack">
    <h2 class="h">Images folder</h2>
    {#if imageDir.status === 'unsupported'}
      <p class="small">This browser cannot save to a folder. Images stay in this browser only.</p>
    {:else if imageDir.status === 'demo'}
      <p class="small">Demo mode keeps images in the browser only.</p>
    {:else if imageDir.status === 'connected'}
      <p class="small ok">✓ Images are saved as files in the folder <strong>{imageDir.name}</strong>.</p>
      <div class="row"><button class="small" onclick={chooseImageDir}>Use a different folder</button></div>
    {:else if imageDir.status === 'needs-permission'}
      <p class="small">Chrome needs your OK to use the folder <strong>{imageDir.name}</strong> again.</p>
      <div class="row">
        <button class="primary" onclick={allowImageDir}>Allow</button>
        <button class="small" onclick={chooseImageDir}>Choose another folder</button>
      </div>
    {:else}
      <p class="small">
        Images are saved as separate files, so the data file stays small. Choose a folder, for example a new folder
        named "Habit images" next to your data file.
      </p>
      <div class="row"><button class="primary" onclick={chooseImageDir}>Choose images folder</button></div>
    {/if}
    {#if imageDir.error}<p class="small err">{imageDir.error}</p>{/if}
    <p class="small muted">
      To have images on another device, copy this folder there and choose it in the app. If an image is missing on a
      device, the app shows an empty space.
    </p>
  </div>

  <div class="card stack">
    <h2 class="h">Copy between devices</h2>
    <p class="small">
      Export saves a copy of all data. Import merges a copy from another device into this one.
      For each item, the newer version stays. Nothing on this device is lost.
    </p>
    <div class="row">
      <button onclick={exportFile}>Export a copy</button>
      <label class="file">
        <input type="file" accept="application/json,.json" onchange={doImport} />
        <span class="button">Import a copy…</span>
      </label>
      <span class="small muted">Last import: {when(lastImport)}</span>
    </div>
    {#if message}<p class="ok small">{message}</p>{/if}
    {#if error}<p class="err small">{error}</p>{/if}
  </div>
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

  .file input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
  }

  .button {
    display: inline-block;
    border: 1px solid var(--line);
    background: var(--surface);
    border-radius: 999px;
    padding: 0.45rem 1rem;
    cursor: pointer;
  }

  .file:focus-within .button,
  .button:hover {
    border-color: var(--accent);
  }

  .ok {
    color: var(--accent);
  }

  .err {
    color: #b0574a;
  }
</style>
