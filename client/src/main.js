import './polyfill.js'
import { mount } from 'svelte'
import '@fontsource/andika/latin-700.css' // headings: a typeface drawn for new readers
import './app.css'
import { apply } from './lib/prefs.js'
import App from './App.svelte'

apply() // theme, text size and language before the first screen draws

// `npm run preview:ui` only: sample data in place of the Rust side. Dropped from real builds.
// `npm run build:web` (the /learn PWA): the browser answers what Rust answers in the apps.
const preview =
  import.meta.env.MODE === 'preview' ? import('./dev/preview.js')
  : import.meta.env.MODE === 'web' ? import('./web/runtime.js')
  : Promise.resolve()
preview.then(() => mount(App, { target: document.getElementById('app') }))
