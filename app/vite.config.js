import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  // Relative paths, so that the built app works at any address, also in a sub-folder such as a GitHub Pages site.
  base: './',
  plugins: [svelte()],
})
