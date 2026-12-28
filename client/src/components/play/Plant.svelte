<script>
  import { t } from '../../lib/i18n.js'
  import { PARTS } from '../../lib/play.js'

  let { challenge, locked, onwin, onnote } = $props()
  let tapped = $state(null)
  const names = { roots: 'Roots', stem: 'Stem', leaf: 'Leaf', flower: 'Flower', fruit: 'Fruit' }

  function tap(part) {
    if (locked) return
    tapped = part
    if (part === challenge.part) onwin()
    else onnote(t(PARTS[part]))
  }
  const key = (e, part) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), tap(part))
</script>

{#snippet part(id, art, label)}
  <g class="part" class:on={tapped === id} role="button" tabindex="0" aria-label={t(names[id])} onclick={() => tap(id)} onkeydown={(e) => key(e, id)}>
    {@render art()}
    {@render label()}
  </g>
{/snippet}

<svg viewBox="0 0 320 330" role="group" aria-label={t('A bean plant')}>
  <path d="M0 232Q160 218 320 232V330H0Z" fill="#6b4329" />
  {#snippet roots()}<path d="M160 228V306M160 246Q130 262 112 294M160 246Q190 262 210 292M160 268Q142 284 138 312M160 268Q180 284 184 312" fill="none" stroke="#efd9b5" stroke-width="7" stroke-linecap="round" /><path d="M100 236H222V318H100Z" fill="transparent" />{/snippet}
  {#snippet rootsL()}<text x="226" y="286">{t('Roots')}</text>{/snippet}
  {@render part('roots', roots, rootsL)}
  {#snippet stem()}<path d="M160 230Q152 160 160 78" fill="none" stroke="#5fbf6b" stroke-width="12" stroke-linecap="round" /><path d="M144 90H176V228H144Z" fill="transparent" />{/snippet}
  {#snippet stemL()}<text x="174" y="214">{t('Stem')}</text>{/snippet}
  {@render part('stem', stem, stemL)}
  {#snippet leaf()}<path d="M156 176Q110 176 78 132Q138 118 156 176Z" fill="#3fa650" /><path d="M156 176Q120 152 92 138" stroke="#1f6d33" stroke-width="3" fill="none" />{/snippet}
  {#snippet leafL()}<text x="70" y="122" text-anchor="end">{t('Leaf')}</text>{/snippet}
  {@render part('leaf', leaf, leafL)}
  {#snippet fruit()}<path d="M160 138Q190 124 214 132" stroke="#5fbf6b" stroke-width="6" fill="none" /><path d="M212 126Q238 128 252 172Q238 186 226 170Q220 146 208 140Z" fill="#8ccf5a" /><circle cx="226" cy="142" r="5" fill="#5f9e35" /><circle cx="233" cy="156" r="5" fill="#5f9e35" /><circle cx="239" cy="170" r="5" fill="#5f9e35" /><path d="M196 114H262V192H196Z" fill="transparent" />{/snippet}
  {#snippet fruitL()}<text x="262" y="150">{t('Fruit')}</text>{/snippet}
  {@render part('fruit', fruit, fruitL)}
  {#snippet flower()}{#each [0, 72, 144, 216, 288] as a}<ellipse cx="160" cy="34" rx="13" ry="21" fill="#f7a8c4" transform="rotate({a} 160 56)" />{/each}<circle cx="160" cy="56" r="12" fill="#f59e0b" />{/snippet}
  {#snippet flowerL()}<text x="206" y="50">{t('Flower')}</text>{/snippet}
  {@render part('flower', flower, flowerL)}
</svg>

<style>
  svg { width: min(100%, 360px); height: auto; margin: 0 auto; display: block; border-radius: 14px; background: #1a5238; }
  .part { cursor: pointer; outline: none; }
  text { font: 700 16px var(--display); fill: #fff; }
  .part.on text { fill: #fbbf24; }
  .part:focus-visible text, .part:hover text { text-decoration: underline; }
</style>
