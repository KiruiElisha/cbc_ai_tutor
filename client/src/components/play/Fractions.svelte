<script>
  import { t, tf } from '../../lib/i18n.js'

  let { challenge, locked, onwin, onnote } = $props()
  let eaten = $state(Array(challenge.of).fill(false))
  const n = $derived(eaten.filter(Boolean).length)
  const slice = 360 / challenge.of
  const at = (deg, r) => [r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180)].map((v) => v.toFixed(2)).join(' ')
  const shape = `M0 0L${at(0, 88)}A88 88 0 0 1 ${at(slice, 88)}Z`

  function eat(i) {
    if (locked) return
    eaten[i] = !eaten[i]
    if (n === challenge.take) onwin()
    else onnote(tf('You ate {a}/{b}.', { a: n, b: challenge.of }))
  }
</script>

<div class="plate">
  <svg viewBox="-100 -100 200 200" role="group" aria-label={tf('A chapati cut into {n} equal pieces', { n: challenge.of })}>
    <circle r="96" class="dish" />
    {#each eaten as gone, i}
      <g class="piece" class:gone transform="rotate({i * slice})" role="checkbox" aria-checked={gone} aria-label="{t('Piece')} {i + 1}" tabindex="0"
        onclick={() => eat(i)} onkeydown={(e) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), eat(i))}>
        <path d={shape} />
        <g class="spots" transform="rotate({slice / 2})"><ellipse cy="-62" rx="6" ry="4.5" /><ellipse cy="-38" rx="3.5" ry="3" /></g>
      </g>
    {/each}
  </svg>
  <div class="fraction" aria-hidden="true"><span>{n}</span><span>{challenge.of}</span></div>
</div>

<style>
  .plate { display: flex; align-items: center; justify-content: center; gap: clamp(20px, 7vw, 48px); }
  svg { width: clamp(170px, 52vw, 230px); height: auto; }
  .dish { fill: none; stroke: rgb(255 255 255 / 0.35); stroke-width: 2; stroke-dasharray: 5 6; }
  .piece { cursor: pointer; outline: none; }
  .piece path { fill: #efc27a; stroke: #0f3d2a; stroke-width: 4; stroke-linejoin: round; transition: opacity 0.18s; }
  .spots { fill: #b9742c; opacity: 0.75; }
  .piece.gone path { opacity: 0.12; }
  .piece.gone .spots { opacity: 0; }
  .piece:focus-visible path { stroke: #fff; }
  .fraction { font: 700 3.4rem/1 var(--display); display: grid; text-align: center; min-width: 1.2em; }
  .fraction span:first-child { border-bottom: 4px solid #fff; padding-bottom: 8px; }
  .fraction span:last-child { padding-top: 10px; }
</style>
