<script>
  import { t } from '../../lib/i18n.js'
  import { GAMES, gamesFor } from '../../lib/play.js'
  import { myGrade } from '../../lib/young.js'
  import Empty from '../../components/Empty.svelte'
  import Game from '../../components/play/Game.svelte'
  import TopBar from '../../components/TopBar.svelte'

  let { params } = $props()
  const games = gamesFor(myGrade())
  const game = $derived(GAMES[params.game] ? params.game : null)
</script>

<TopBar title={t(game ? GAMES[game].title : 'Play and learn')} backTo={game ? '/play' : '/'} />
<div class="page" style="max-width: 720px">
  {#if game}
    <Game {game} />
  {:else if games.length}
    <div class="games">
      {#each games as g}<a href={'#/play/' + g.key}><span>{g.icon}</span><b>{t(g.title)}</b></a>{/each}
    </div>
  {:else}
    <Empty icon="🧮" title={t('Try the maths drills')}><a class="btn" href="#/drill">{t('Maths drills')}</a></Empty>
  {/if}
</div>

<style>
  .games { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
  .games a { display: grid; justify-items: center; gap: 8px; padding: 22px 12px; border-radius: 20px; background: var(--board); color: #fff; text-decoration: none; text-align: center; font: 700 1.1rem/1.3 var(--display); }
  .games span { font-size: 3rem; line-height: 1; }
</style>
