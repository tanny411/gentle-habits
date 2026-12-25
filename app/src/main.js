import { mount } from 'svelte'
import './app.css'
import App from './App.svelte'
import { startStore } from './lib/store.svelte.js'
import { initFileSync } from './lib/filesync.svelte.js'
import { initImageDir } from './lib/imagestore.svelte.js'

startStore().then(() => Promise.all([initFileSync(), initImageDir()]))

// The service worker caches files. In development this would show old code, so it runs only in the built app.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
}

export default mount(App, { target: document.getElementById('app') })
